#!/usr/bin/env python3
"""
MediCheck · Zero-QMP HCI Statistical Evaluation Pipeline (Sesi 5)
Kelompok 5 · Kelas B · S1 Informatika FATISDA UNS

Implements rigorous psychometric & paired statistical testing aligned with:
- Perrig et al. (2024): Zero Questionable Measurement Practices (full scales,
  Cronbach's alpha + McDonald's omega, paired normality checks & effect sizes).
- Sharfina & Santoso (2016): Indonesian 10-item System Usability Scale (SUS 0-100).
- Hart (2006): Full 6-dimension Raw NASA-TLX (no subscales dropped; Mental Demand
  & Frustration analyzed alongside all 6 dimensions).
- Jiang et al. (2022): 5-item ACCEPT (1-5) + Behavioral Triage Adoption (ADOPT)
  with Exact Binomial McNemar test.

Usage:
  python analysis/analyze_results.py --demo
  python analysis/analyze_results.py path/to/collected_data.csv
"""

from __future__ import annotations

import argparse
import csv
import math
import os
import random
import statistics
import sys
from collections import defaultdict
from typing import Dict, List, Optional, Tuple

try:
    from scipy import stats as scipy_stats  # type: ignore
    HAS_SCIPY = True
except Exception:
    scipy_stats = None
    HAS_SCIPY = False


PATTERNS = {
    1: (("v1", "CASE1"), ("v2", "CASE2")),
    2: (("v2", "CASE1"), ("v1", "CASE2")),
    3: (("v1", "CASE2"), ("v2", "CASE3")),
    4: (("v2", "CASE2"), ("v1", "CASE3")),
    5: (("v1", "CASE3"), ("v2", "CASE1")),
    6: (("v2", "CASE3"), ("v1", "CASE1")),
}

SUS_COLS = [f"sus_{i}" for i in range(1, 11)]
ACCEPT_COLS = [f"accept_{i}" for i in range(1, 6)]
TLX_COLS = [
    "tlx_mental",
    "tlx_physical",
    "tlx_temporal",
    "tlx_performance",
    "tlx_effort",
    "tlx_frustration",
]

TLX_LABELS = {
    "tlx_mental": "NASA-TLX: Mental Demand (1-10)",
    "tlx_physical": "NASA-TLX: Physical Demand (1-10)",
    "tlx_temporal": "NASA-TLX: Temporal Demand (1-10)",
    "tlx_performance": "NASA-TLX: Performance Failure (1-10)",
    "tlx_effort": "NASA-TLX: Effort (1-10)",
    "tlx_frustration": "NASA-TLX: Frustration (1-10)",
}

ALL_CSV_COLS = (
    ["pid", "pola", "sesi", "version", "case_id", "uncert_ratio", "adopt_concordant", "epistemic_rating"]
    + SUS_COLS
    + ACCEPT_COLS
    + TLX_COLS
)


# ---------------------------------------------------------------------------
# Pure-Python Statistical Fallbacks (guaranteed execution even without scipy)
# ---------------------------------------------------------------------------
def _norm_cdf(z: float) -> float:
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def _betacf(a: float, b: float, x: float) -> float:
    """Continued fraction for regularized incomplete beta function (Lentz's method)."""
    max_iter = 200
    eps = 3.0e-12
    fpmin = 1.0e-30
    qab = a + b
    qap = a + 1.0
    qam = a - 1.0
    c = 1.0
    d = 1.0 - qab * x / qap
    if abs(d) < fpmin:
        d = fpmin
    d = 1.0 / d
    h = d
    for m in range(1, max_iter + 1):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        if abs(d) < fpmin:
            d = fpmin
        c = 1.0 + aa / c
        if abs(c) < fpmin:
            c = fpmin
        d = 1.0 / d
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        if abs(d) < fpmin:
            d = fpmin
        c = 1.0 + aa / c
        if abs(c) < fpmin:
            c = fpmin
        d = 1.0 / d
        delta = d * c
        h *= delta
        if abs(delta - 1.0) < eps:
            break
    return h


def _reg_inc_beta(a: float, b: float, x: float) -> float:
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    bt = math.exp(
        math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1.0 - x)
    )
    if x < (a + 1.0) / (a + b + 2.0):
        return bt * _betacf(a, b, x) / a
    return 1.0 - bt * _betacf(b, a, 1.0 - x) / b


def two_tailed_t_pvalue(t_stat: float, df: int) -> float:
    if HAS_SCIPY:
        return float(2.0 * scipy_stats.t.sf(abs(t_stat), df))
    if df <= 0:
        return 1.0
    x = df / (df + t_stat * t_stat)
    return float(_reg_inc_beta(0.5 * df, 0.5, x))


def shapiro_normality(diffs: List[float]) -> Tuple[float, float, str]:
    """Returns (statistic, p_value, test_name)."""
    if len(diffs) < 3:
        return float("nan"), 1.0, "N<3"
    if HAS_SCIPY:
        res = scipy_stats.shapiro(diffs)
        return float(res.statistic), float(res.pvalue), "Shapiro-Wilk"
    # Fallback: D'Agostino/Jarque-Bera approximation on sample skewness & kurtosis
    n = len(diffs)
    mean = sum(diffs) / n
    m2 = sum((x - mean) ** 2 for x in diffs) / n
    if m2 <= 1e-12:
        return 1.0, 1.0, "JB-fallback"
    m3 = sum((x - mean) ** 3 for x in diffs) / n
    m4 = sum((x - mean) ** 4 for x in diffs) / n
    skew = m3 / (m2 ** 1.5)
    kurt = m4 / (m2 ** 2) - 3.0
    jb = (n / 6.0) * (skew ** 2 + 0.25 * (kurt ** 2))
    # Chi-square(df=2) survival function is simply exp(-jb/2)
    p = math.exp(-0.5 * jb)
    return float(jb), float(min(1.0, max(0.0, p))), "Jarque-Bera (no scipy)"


def paired_t_test(x_v1: List[float], x_v2: List[float]) -> Tuple[float, float, float]:
    """Paired t-test on d = v2 - v1. Returns (t_stat, p_val, cohens_dz)."""
    diffs = [b - a for a, b in zip(x_v1, x_v2)]
    n = len(diffs)
    if n < 2:
        return 0.0, 1.0, 0.0
    mean_d = statistics.mean(diffs)
    sd_d = statistics.stdev(diffs)
    if sd_d <= 1e-12:
        return 0.0, 1.0, 0.0
    t_stat = mean_d / (sd_d / math.sqrt(n))
    p_val = two_tailed_t_pvalue(t_stat, n - 1)
    dz = mean_d / sd_d
    return float(t_stat), float(p_val), float(dz)


def wilcoxon_signed_rank(x_v1: List[float], x_v2: List[float]) -> Tuple[float, float, float]:
    """Wilcoxon signed-rank on d = v2 - v1. Returns (W_stat, p_val, rank_biserial_r)."""
    diffs = [b - a for a, b in zip(x_v1, x_v2) if abs(b - a) > 1e-12]
    n = len(diffs)
    if n == 0:
        return 0.0, 1.0, 0.0

    # Rank absolute differences with average ranks for ties
    indexed = sorted([(abs(d), d) for d in diffs], key=lambda item: item[0])
    ranks: List[Tuple[float, float]] = []
    i = 0
    tie_correction = 0.0
    while i < n:
        j = i
        while j + 1 < n and abs(indexed[j + 1][0] - indexed[i][0]) < 1e-12:
            j += 1
        avg_rank = 0.5 * ((i + 1) + (j + 1))
        t = j - i + 1
        if t > 1:
            tie_correction += (t ** 3 - t)
        for k in range(i, j + 1):
            ranks.append((avg_rank, indexed[k][1]))
        i = j + 1

    w_pos = sum(r for r, d in ranks if d > 0)
    w_neg = sum(r for r, d in ranks if d < 0)
    w_stat = min(w_pos, w_neg)
    total_rank = n * (n + 1) / 2.0
    r_rb = (w_pos - w_neg) / total_rank if total_rank > 0 else 0.0

    if HAS_SCIPY:
        try:
            res = scipy_stats.wilcoxon(x_v2, x_v1, zero_method="wilcox", alternative="two-sided")
            return float(res.statistic), float(res.pvalue), float(r_rb)
        except Exception:
            pass

    mean_w = n * (n + 1) / 4.0
    var_w = (n * (n + 1) * (2 * n + 1) - 0.5 * tie_correction) / 24.0
    if var_w <= 1e-12:
        return float(w_stat), 1.0, float(r_rb)
    z = (abs(w_stat - mean_w) - 0.5) / math.sqrt(var_w)
    p_val = 2.0 * (1.0 - _norm_cdf(max(0.0, z)))
    return float(w_stat), float(min(1.0, max(0.0, p_val))), float(r_rb)


def exact_mcnemar(v1_ok: List[int], v2_ok: List[int]) -> Tuple[int, int, float]:
    """Exact two-sided binomial McNemar test. Returns (b_v1wrong_v2right, c_v1right_v2wrong, p_val)."""
    b = sum(1 for a, c_val in zip(v1_ok, v2_ok) if a == 0 and c_val == 1)
    c = sum(1 for a, c_val in zip(v1_ok, v2_ok) if a == 1 and c_val == 0)
    m = b + c
    if m == 0:
        return b, c, 1.0
    k = min(b, c)
    # Two-sided exact binomial tail probability at p=0.5
    tail = sum(math.comb(m, i) for i in range(0, k + 1)) / (2 ** m)
    p_val = min(1.0, 2.0 * tail)
    return b, c, float(p_val)


# ---------------------------------------------------------------------------
# Psychometrics: Cronbach's Alpha & McDonald's Omega (Total, 1-Factor)
# ---------------------------------------------------------------------------
def _sample_cov_matrix(matrix: List[List[float]]) -> List[List[float]]:
    """matrix: N rows (respondents) x K cols (items)."""
    n = len(matrix)
    k = len(matrix[0])
    means = [sum(row[j] for row in matrix) / n for j in range(k)]
    cov = [[0.0] * k for _ in range(k)]
    denom = max(1, n - 1)
    for i in range(k):
        for j in range(i, k):
            s = sum((row[i] - means[i]) * (row[j] - means[j]) for row in matrix) / denom
            cov[i][j] = s
            cov[j][i] = s
    return cov


def cronbach_alpha(matrix: List[List[float]]) -> float:
    """Computes Cronbach's alpha for N x K item matrix."""
    if len(matrix) < 3 or len(matrix[0]) < 2:
        return float("nan")
    k = len(matrix[0])
    cov = _sample_cov_matrix(matrix)
    item_var_sum = sum(cov[i][i] for i in range(k))
    total_var = sum(cov[i][j] for i in range(k) for j in range(k))
    if total_var <= 1e-12:
        return float("nan")
    return float((k / (k - 1.0)) * (1.0 - item_var_sum / total_var))


def mcdonald_omega(matrix: List[List[float]]) -> float:
    """
    Computes single-factor McDonald's omega_t using iterative principal axis
    factoring (PAF) on the covariance matrix:
      omega = (sum(lambda_i))^2 / ((sum(lambda_i))^2 + sum(theta_ii))
    """
    if len(matrix) < 3 or len(matrix[0]) < 2:
        return float("nan")
    k = len(matrix[0])
    cov = _sample_cov_matrix(matrix)
    diag = [max(cov[i][i], 1e-9) for i in range(k)]

    # Initial communalities: max absolute off-diagonal covariance scaled
    h2 = []
    for i in range(k):
        max_off = max(abs(cov[i][j]) for j in range(k) if j != i)
        h2.append(min(diag[i] * 0.92, max_off))

    loadings = [0.0] * k
    for _ in range(25):
        # Reduced covariance matrix with h2 on diagonal
        red = [[cov[i][j] if i != j else h2[i] for j in range(k)] for i in range(k)]
        # Power iteration for dominant eigenvector
        v = [1.0 / math.sqrt(k)] * k
        eigval = 0.0
        for _ in range(40):
            w = [sum(red[i][j] * v[j] for j in range(k)) for i in range(k)]
            norm = math.sqrt(sum(x * x for x in w))
            if norm <= 1e-12:
                break
            v = [x / norm for x in w]
            eigval = norm
        if eigval <= 1e-12:
            return cronbach_alpha(matrix)
        # Ensure positive total loading orientation
        if sum(v) < 0:
            v = [-x for x in v]
        loadings = [math.sqrt(eigval) * x for x in v]
        h2 = [min(diag[i] * 0.98, max(0.0, loadings[i] ** 2)) for i in range(k)]

    sum_l_sq = (sum(loadings)) ** 2
    sum_err = sum(max(0.0, diag[i] - loadings[i] ** 2) for i in range(k))
    if sum_l_sq + sum_err <= 1e-12:
        return float("nan")
    return float(sum_l_sq / (sum_l_sq + sum_err))


# ---------------------------------------------------------------------------
# Scale Scoring (SUS, ACCEPT, Raw NASA-TLX)
# ---------------------------------------------------------------------------
def score_sus(row: Dict[str, float]) -> Tuple[float, List[float]]:
    """
    Indonesian SUS (Sharfina & Santoso, 2016):
    Odd items (1,3,5,7,9): (val - 1); Even items (2,4,6,8,10): (5 - val).
    Total score = sum * 2.5 (0 to 100).
    Returns (sus_score, aligned_item_scores_0_to_4).
    """
    aligned = []
    for idx, col in enumerate(SUS_COLS, start=1):
        val = float(row[col])
        aligned.append((val - 1.0) if idx % 2 == 1 else (5.0 - val))
    return sum(aligned) * 2.5, aligned


def score_accept(row: Dict[str, float]) -> Tuple[float, List[float]]:
    vals = [float(row[col]) for col in ACCEPT_COLS]
    return sum(vals) / len(vals), vals


def score_tlx(row: Dict[str, float]) -> Tuple[float, List[float]]:
    vals = [float(row[col]) for col in TLX_COLS]
    return sum(vals) / len(vals), vals


def _clamp(val: float, lo: int, hi: int) -> int:
    return int(max(lo, min(hi, round(val))))


# ---------------------------------------------------------------------------
# Synthetic 24-Participant Counterbalanced Demo Dataset Generator
# ---------------------------------------------------------------------------
def generate_demo_dataset(output_path: str, n_participants: int = 24, seed: int = 2026) -> List[Dict[str, str]]:
    rng = random.Random(seed)
    rows: List[Dict[str, str]] = []

    for idx in range(1, n_participants + 1):
        pid = f"P{idx:03d}"
        pola = ((idx - 1) % 6) + 1
        # Participant-level random intercept (captures within-subjects correlation)
        user_ability = rng.gauss(0.0, 0.35)
        user_workload = rng.gauss(0.0, 0.7)

        for sesi_idx, (version, case_id) in enumerate(PATTERNS[pola], start=1):
            is_v2 = version == "v2"

            # Realistic psychometric item generation
            sus_latent = (4.15 if is_v2 else 3.20) + user_ability + rng.gauss(0.0, 0.22)
            sus_raw = {}
            for item_num in range(1, 11):
                if item_num % 2 == 1:
                    sus_raw[f"sus_{item_num}"] = _clamp(sus_latent + rng.gauss(0.0, 0.55), 1, 5)
                else:
                    # Even items are reverse-coded in SUS
                    sus_raw[f"sus_{item_num}"] = _clamp((6.0 - sus_latent) + rng.gauss(0.0, 0.55), 1, 5)

            acc_latent = (4.22 if is_v2 else 3.25) + 0.8 * user_ability + rng.gauss(0.0, 0.25)
            acc_raw = {
                f"accept_{j}": _clamp(acc_latent + rng.gauss(0.0, 0.50), 1, 5)
                for j in range(1, 6)
            }

            # Raw NASA-TLX (1-10, lower = less cognitive load / frustration)
            tlx_base = (3.3 if is_v2 else 5.5) + user_workload
            tlx_raw = {
                "tlx_mental": _clamp(tlx_base + (0.2 if is_v2 else 1.1) + rng.gauss(0.0, 0.9), 1, 10),
                "tlx_physical": _clamp(2.2 + 0.3 * user_workload + rng.gauss(0.0, 0.8), 1, 10),
                "tlx_temporal": _clamp(tlx_base - 0.3 + rng.gauss(0.0, 0.9), 1, 10),
                "tlx_performance": _clamp(tlx_base - (0.5 if is_v2 else 0.0) + rng.gauss(0.0, 0.9), 1, 10),
                "tlx_effort": _clamp(tlx_base + (0.0 if is_v2 else 0.6) + rng.gauss(0.0, 0.9), 1, 10),
                "tlx_frustration": _clamp(tlx_base + (-0.2 if is_v2 else 1.2) + rng.gauss(0.0, 0.9), 1, 10),
            }

            adopt_prob = 0.88 if is_v2 else 0.54
            adopt_ok = 1 if rng.random() < adopt_prob else 0
            epi_rating = _clamp((4.3 if is_v2 else 3.1) + 0.5 * user_ability + rng.gauss(0.0, 0.55), 1, 5)
            uncert_ratio = round(rng.choice([0.33, 0.33, 0.67]) if is_v2 else rng.choice([0.00, 0.33]), 2)

            row: Dict[str, str] = {
                "pid": pid,
                "pola": str(pola),
                "sesi": str(sesi_idx),
                "version": version,
                "case_id": case_id,
                "uncert_ratio": f"{uncert_ratio:.2f}",
                "adopt_concordant": str(adopt_ok),
                "epistemic_rating": str(epi_rating),
            }
            for k, v in {**sus_raw, **acc_raw, **tlx_raw}.items():
                row[k] = str(v)
            rows.append(row)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=ALL_CSV_COLS)
        writer.writeheader()
        writer.writerows(rows)
    return rows


# ---------------------------------------------------------------------------
# Main Analysis Pipeline & Report Formatter
# ---------------------------------------------------------------------------
def load_csv(path: str) -> List[Dict[str, str]]:
    with open(path, "r", newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def median_iqr(vals: List[float]) -> Tuple[float, float]:
    s = sorted(vals)
    n = len(s)
    med = statistics.median(s)
    mid = n // 2
    q1 = statistics.median(s[:mid]) if mid > 0 else s[0]
    q3 = statistics.median(s[mid + (n % 2):]) if mid > 0 else s[-1]
    return float(med), float(q3 - q1)


def sig_stars(p: float) -> str:
    if p < 0.001:
        return "***"
    if p < 0.01:
        return "**"
    if p < 0.05:
        return "*"
    return "ns"


def one_sample_t_test(vals: List[float], mu0: float) -> Tuple[float, float, float]:
    """One-sample t-test against HCI benchmark mu0. Returns (t_stat, p_val, cohens_d)."""
    n = len(vals)
    if n < 2:
        return 0.0, 1.0, 0.0
    m = statistics.mean(vals)
    sd = statistics.stdev(vals)
    if sd <= 1e-12:
        return 0.0, 1.0, 0.0
    t_stat = (m - mu0) / (sd / math.sqrt(n))
    p_val = two_tailed_t_pvalue(t_stat, n - 1)
    d = (m - mu0) / sd
    return float(t_stat), float(p_val), float(d)


def analyze_single_system(rows: List[Dict[str, str]], source_label: str) -> None:
    """Zero-QMP Single-System Benchmark Analysis for Program 2 (MediCheck Auto-XAI)."""
    n = len(rows)
    case_counts: Dict[str, int] = defaultdict(int)
    case_ok: Dict[str, int] = defaultdict(int)
    metrics: Dict[str, List[float]] = defaultdict(list)
    sus_mat: List[List[float]] = []
    acc_mat: List[List[float]] = []
    tlx_mat: List[List[float]] = []
    adopt_ok: List[int] = []

    for r in rows:
        cid = r.get("case_id", "CASE1").strip().upper()
        case_counts[cid] += 1
        sus_score, sus_items = score_sus(r)
        acc_score, acc_items = score_accept(r)
        tlx_score, tlx_items = score_tlx(r)
        metrics["SUS (0-100)"].append(sus_score)
        metrics["ACCEPT (1-5)"].append(acc_score)
        metrics["Raw NASA-TLX Mean (1-10)"].append(tlx_score)
        for col in TLX_COLS:
            metrics[TLX_LABELS[col]].append(float(r[col]))
        sus_mat.append(sus_items)
        acc_mat.append(acc_items)
        tlx_mat.append(tlx_items)
        ok = int(float(r.get("adopt_concordant", 0) or 0))
        adopt_ok.append(ok)
        case_ok[cid] += ok

    print("=" * 84)
    print("  MEDICHECK PROGRAM 2 (AUTO-XAI) · LAPORAN STATISTIK BENCHMARK BEBAS-QMP")
    print("  Kelompok 5 · Kelas B · S1 Informatika FATISDA UNS")
    print("=" * 84)
    print(f"Sumber data   : {source_label}")
    print(f"Engine stats  : {'SciPy + Exact Binomial' if HAS_SCIPY else 'Pure-Python Exact Fallback'}")
    print(f"Total peserta : N = {n} (Single-System MediCheck Adaptive XAI)")
    c_dist = ", ".join(f"{k}: {v}" for k, v in sorted(case_counts.items()))
    print(f"Sebaran kasus : {c_dist}")

    if n < 3:
        print("\n[PERINGATAN] Minimal 3 peserta diperlukan untuk uji statistik.")
        return

    print("\n" + "-" * 84)
    print("1. RELIABILITAS INSTRUMEN (Zero-QMP: Cronbach's alpha & McDonald's omega)")
    print("-" * 84)
    print(f"{'Skala (Jumlah Butir)':<36} | {'Cronbach alpha':>14} | {'McDonald omega':>14}")
    print("-" * 84)
    for label, mat in (
        ("SUS (10 butir, Sharfina 2016)", sus_mat),
        ("ACCEPT (5 butir, Jiang 2022)", acc_mat),
        ("Raw NASA-TLX (6 dimensi utuh)", tlx_mat),
    ):
        print(f"{label:<36} | {cronbach_alpha(mat):14.3f} | {mcdonald_omega(mat):14.3f}")

    print("\n" + "-" * 84)
    print("2. UJI BENCHMARK ONE-SAMPLE (MediCheck Adaptive XAI vs Standar HCI)")
    print("-" * 84)
    benchmarks = [
        ("SUS (0-100)", 68.0, ">="),
        ("ACCEPT (1-5)", 3.5, ">="),
        ("Raw NASA-TLX Mean (1-10)", 5.0, "<="),
        ("NASA-TLX: Mental Demand (1-10)", 5.0, "<="),
        ("NASA-TLX: Frustration (1-10)", 5.0, "<="),
    ]
    for m_name, mu0, direction in benchmarks:
        vals = metrics[m_name]
        mean_v, sd_v = statistics.mean(vals), statistics.stdev(vals)
        med_v, iqr_v = median_iqr(vals)
        _, p_norm, norm_name = shapiro_normality(vals)
        t_stat, p_t, d_eff = one_sample_t_test(vals, mu0)
        w_stat, p_w, r_rb = wilcoxon_signed_rank([mu0] * n, vals)
        print(f"\n[{m_name}]  (Target Benchmark: {direction} {mu0:.2f})")
        print(f"  Deskriptif      : Mean = {mean_v:6.2f} (SD = {sd_v:5.2f}) | Median = {med_v:5.2f} (IQR = {iqr_v:4.2f})")
        print(f"  Normalitas      : {norm_name} p = {p_norm:.4f}")
        print(f"  One-Sample t    : t({n - 1}) = {t_stat:+6.3f}, p = {p_t:.4f} ({sig_stars(p_t)}), Cohen's d = {d_eff:+.3f}")
        print(f"  Wilcoxon S-Rank : W = {w_stat:6.1f}, p = {p_w:.4f} ({sig_stars(p_w)}), Rank-Biserial r = {r_rb:+.3f}")

    print("\n" + "-" * 84)
    print("3. KETEPATAN KEPUTUSAN TRIASE (ADOPT — Exact Binomial vs 50% Baseline)")
    print("-" * 84)
    k_ok = sum(adopt_ok)
    acc_pct = 100.0 * k_ok / n
    k_min = min(k_ok, n - k_ok)
    p_binom = min(1.0, 2.0 * sum(math.comb(n, i) for i in range(0, k_min + 1)) / (2 ** n))
    print(f"  Akurasi ADOPT Total : {k_ok}/{n} ({acc_pct:.1f}%) | Exact Binomial p = {p_binom:.4f} ({sig_stars(p_binom)})")
    for cid in sorted(case_counts.keys()):
        cn = case_counts[cid]
        co = case_ok[cid]
        print(f"    - {cid:<8} : {co}/{cn} ({(100.0 * co / cn):.1f}%)")
    print("=" * 84)


def analyze(rows: List[Dict[str, str]], source_label: str) -> None:
    by_pid: Dict[str, Dict[str, Dict[str, str]]] = defaultdict(dict)
    pola_counts: Dict[str, set] = defaultdict(set)

    for r in rows:
        pid = r["pid"].strip()
        ver = r["version"].strip().lower()
        by_pid[pid][ver] = r
        pola_counts[r.get("pola", "?")].add(pid)

    paired_pids = sorted([pid for pid, d in by_pid.items() if "v1" in d and "v2" in d])
    if len(paired_pids) < 3 and len(rows) >= 3:
        analyze_single_system(rows, source_label)
        return
    n_pairs = len(paired_pids)

    print("=" * 84)
    print("  MEDICHECK · LAPORAN ANALISIS STATISTIK HCI BEBAS-QMP (Perrig et al., 2024)")
    print("  Kelompok 5 · Kelas B · S1 Informatika FATISDA UNS")
    print("=" * 84)
    print(f"Sumber data   : {source_label}")
    print(f"Engine stats  : {'SciPy + Exact Binomial' if HAS_SCIPY else 'Pure-Python Exact Fallback (zero-dependency)'}")
    print(f"Total baris   : {len(rows)} | Partisipan berpasangan (v1 & v2): N = {n_pairs}")
    dist_str = ", ".join(f"Pola {k}: {len(v)}" for k, v in sorted(pola_counts.items()))
    print(f"Counterbalance: {dist_str}")

    if n_pairs < 3:
        print("\n[PERINGATAN] Minimal 3 partisipan berpasangan diperlukan untuk uji statistik.")
        return

    # Collect per-version matrices & paired vectors
    metrics_v1: Dict[str, List[float]] = defaultdict(list)
    metrics_v2: Dict[str, List[float]] = defaultdict(list)
    items_mat: Dict[str, Dict[str, List[List[float]]]] = {
        "v1": {"SUS": [], "ACCEPT": [], "TLX": []},
        "v2": {"SUS": [], "ACCEPT": [], "TLX": []},
    }
    adopt_v1: List[int] = []
    adopt_v2: List[int] = []

    for pid in paired_pids:
        for ver, store in (("v1", metrics_v1), ("v2", metrics_v2)):
            r = by_pid[pid][ver]
            sus_score, sus_items = score_sus(r)
            acc_score, acc_items = score_accept(r)
            tlx_score, tlx_items = score_tlx(r)

            store["SUS (0-100)"].append(sus_score)
            store["ACCEPT (1-5)"].append(acc_score)
            store["Raw NASA-TLX Mean (1-10)"].append(tlx_score)
            for col in TLX_COLS:
                store[TLX_LABELS[col]].append(float(r[col]))
            store["Epistemic Self-Rating (1-5)"].append(float(r.get("epistemic_rating", 0) or 0))

            items_mat[ver]["SUS"].append(sus_items)
            items_mat[ver]["ACCEPT"].append(acc_items)
            items_mat[ver]["TLX"].append(tlx_items)

        adopt_v1.append(int(float(by_pid[pid]["v1"]["adopt_concordant"])))
        adopt_v2.append(int(float(by_pid[pid]["v2"]["adopt_concordant"])))

    # 1. Reliability Table (Cronbach's alpha & McDonald's omega)
    print("\n" + "-" * 84)
    print("1. RELIABILITAS INSTRUMEN (Zero-QMP: Cronbach's alpha & McDonald's omega)")
    print("-" * 84)
    print(f"{'Skala (Jumlah Butir)':<32} | {'v1 alpha':>8} {'v1 omega':>8} | {'v2 alpha':>8} {'v2 omega':>8}")
    print("-" * 84)
    scale_meta = [
        ("SUS (10 butir, Sharfina 2016)", "SUS"),
        ("ACCEPT (5 butir, Jiang 2022)", "ACCEPT"),
        ("Raw NASA-TLX (6 dimensi)", "TLX"),
    ]
    for label, key in scale_meta:
        a1 = cronbach_alpha(items_mat["v1"][key])
        w1 = mcdonald_omega(items_mat["v1"][key])
        a2 = cronbach_alpha(items_mat["v2"][key])
        w2 = mcdonald_omega(items_mat["v2"][key])
        print(f"{label:<32} | {a1:8.3f} {w1:8.3f} | {a2:8.3f} {w2:8.3f}")

    # 2. Paired Comparisons (v1 vs v2)
    print("\n" + "-" * 84)
    print("2. UJI PERBANDINGAN BERPASANGAN WITHIN-SUBJECTS (MediCheck v1 vs MediCheck v2)")
    print("   Selisih dihitung sebagai delta = v2 - v1")
    print("-" * 84)
    metric_order = [
        "SUS (0-100)",
        "ACCEPT (1-5)",
        "Raw NASA-TLX Mean (1-10)",
        "Epistemic Self-Rating (1-5)",
    ] + [TLX_LABELS[c] for c in TLX_COLS]

    for m in metric_order:
        x1 = metrics_v1[m]
        x2 = metrics_v2[m]
        diffs = [b - a for a, b in zip(x1, x2)]
        m1, sd1 = statistics.mean(x1), statistics.stdev(x1)
        m2, sd2 = statistics.mean(x2), statistics.stdev(x2)
        med1, iqr1 = median_iqr(x1)
        med2, iqr2 = median_iqr(x2)
        _, p_norm, norm_name = shapiro_normality(diffs)
        t_stat, p_t, dz = paired_t_test(x1, x2)
        w_stat, p_w, r_rb = wilcoxon_signed_rank(x1, x2)
        rec_test = "Paired t-test" if p_norm >= 0.05 else "Wilcoxon (non-normal)"

        print(f"\n[{m}]")
        print(f"  v1 (Kontrol)      : Mean = {m1:6.2f} (SD = {sd1:5.2f}) | Median = {med1:5.2f} (IQR = {iqr1:4.2f})")
        print(f"  v2 (Adaptive XAI) : Mean = {m2:6.2f} (SD = {sd2:5.2f}) | Median = {med2:5.2f} (IQR = {iqr2:4.2f})")
        print(f"  Normalitas delta  : {norm_name} p = {p_norm:.4f} -> Rekomendasi uji: {rec_test}")
        print(f"  Paired t-test     : t({n_pairs - 1}) = {t_stat:+6.3f}, p = {p_t:.4f} ({sig_stars(p_t)}), Cohen's dz = {dz:+.3f}")
        print(f"  Wilcoxon S-Rank   : W = {w_stat:6.1f}, p = {p_w:.4f} ({sig_stars(p_w)}), Rank-Biserial r = {r_rb:+.3f}")

    # 3. Behavioral Triage Adoption (ADOPT) — Exact McNemar Test
    print("\n" + "-" * 84)
    print("3. KESESUAIAN KEPUTUSAN TRIASE (ADOPT — Exact Binomial McNemar Test)")
    print("-" * 84)
    acc_v1 = 100.0 * sum(adopt_v1) / n_pairs
    acc_v2 = 100.0 * sum(adopt_v2) / n_pairs
    both_ok = sum(1 for a, b in zip(adopt_v1, adopt_v2) if a == 1 and b == 1)
    both_no = sum(1 for a, b in zip(adopt_v1, adopt_v2) if a == 0 and b == 0)
    b_gain, c_loss, p_mcnemar = exact_mcnemar(adopt_v1, adopt_v2)

    print(f"  Akurasi ADOPT v1 (Kontrol)      : {sum(adopt_v1)}/{n_pairs} ({acc_v1:.1f}%)")
    print(f"  Akurasi ADOPT v2 (Adaptive XAI) : {sum(adopt_v2)}/{n_pairs} ({acc_v2:.1f}%)")
    print(f"  Tabel Kontingensi 2x2           : Sama-sama tepat = {both_ok} | v1 salah->v2 tepat (b) = {b_gain}")
    print(f"                                    v1 tepat->v2 salah (c) = {c_loss} | Sama-sama salah = {both_no}")
    print(f"  Exact Binomial McNemar Test     : p = {p_mcnemar:.4f} ({sig_stars(p_mcnemar)})")
    print("=" * 84)
    print("Catatan: * p < .05, ** p < .01, *** p < .001, ns = tidak signifikan.")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="MediCheck Zero-QMP HCI Statistical Evaluation Pipeline (SUS, ACCEPT, Raw NASA-TLX, ADOPT)."
    )
    parser.add_argument("csv_path", nargs="?", help="Path ke file CSV data evaluasi yang terkumpul.")
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Buat dataset simulasi 24 partisipan counterbalanced (6 pola) dan jalankan analisis lengkap.",
    )
    parser.add_argument(
        "--out",
        default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "sample_24_participants_counterbalanced.csv"),
        help="Lokasi output CSV saat menggunakan --demo.",
    )
    args = parser.parse_args()

    if args.demo:
        rows = generate_demo_dataset(args.out, n_participants=24)
        print(f"[INFO] Dataset simulasi 24 partisipan (48 baris) berhasil dibuat di:\n       {args.out}\n")
        analyze(rows, args.out)
        return 0

    if not args.csv_path:
        parser.print_help()
        return 1

    if not os.path.isfile(args.csv_path):
        print(f"[ERROR] File tidak ditemukan: {args.csv_path}", file=sys.stderr)
        return 1

    rows = load_csv(args.csv_path)
    analyze(rows, args.csv_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

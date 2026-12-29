---
---

Internal: the competitor comparison's render gate now compares the PR and base builds as pairs measured back to back in each run, and fails when the median ratio is over +5% and its 95% confidence interval lies wholly above 0%. No package changes. The heliumui PR and base builds get 51 runs in CI (`COMPARE_GATE_RUNS`) to narrow that interval; competitors stay at 21.

---
---

Internal: the competitor comparison's render gate now compares the PR and base builds as pairs measured back to back in each run, and fails when the median ratio is over +5% and its 95% confidence interval lies wholly above 0%. No package changes.

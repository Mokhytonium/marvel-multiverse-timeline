## Summary

<!-- Briefly describe what this PR changes and why. -->

## Type of Change

- [ ] Data correction / dataset update (`*.csv`)
- [ ] Bug fix (`fix`)
- [ ] New feature (`feat`)
- [ ] Documentation (`docs`)
- [ ] Maintenance / CI (`chore` / `ci`)

## Related Issue

<!-- Link any related issue, e.g. Fixes #12 -->

## Checklist

- [ ] I have read [CONTRIBUTING.md](CONTRIBUTING.md) and kept my diff focused.
- [ ] `npm run validate` passes with zero errors (required if CSV files were changed).
- [ ] `npm run build` passes cleanly (`tsc --noEmit && vite build`).
- [ ] If adding or removing CSV rows, I updated `EXPECTED` in `scripts/validate-data.mjs`.
- [ ] If changing UI behavior, I included a short description or screenshot.

---
type: fixed
---
Docker builds without `ORBIT_VERSION` failed (for example on Coolify)

- The image build reads the version from `apps/web/package.json` when the `ORBIT_VERSION` build arg is unset
- Runtime ignores `ORBIT_VERSION` so deploy UIs can keep it as an environment variable

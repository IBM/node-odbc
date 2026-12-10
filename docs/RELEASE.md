# Release Process

Releases follow a two-phase flow: one or more **release candidates (RC)** are
published first, then the **final release** is cut once the RC is validated.

---

## Phase 1 - Release Candidate

### 1. Bump the version to an RC

Run `npm version prerelease` to bump the version, create the commit, and create the RC tag (configured via `.npmrc`).

```sh
npm version prerelease
```

### 2. Push the branch and RC tag

Tags must follow the `v*.*.*` pattern (the publish workflow is triggered by
this pattern).

```sh
git push origin main
git push origin $(git describe --tags --abbrev=0)
```

### 3. Build & Publish

1. **GitHub Actions**: Pushing the tag triggers the [Create Release workflow](../.github/workflows/create-release.yml). It builds the multi-platform precompiled binaries (Linux, macOS, Windows, and ppc64le), creates the GitHub pre-release with the binary assets attached, and publishes the package to npm under the `rc` dist-tag.
2. **Jenkins Build (IBM i)**: On Jenkins, initiate a tag scan and kick off the build for the pushed tag. Jenkins builds the native addon on the IBM i build node and runs `.github/upload-release-asset.js` to upload the IBM i binary asset to the GitHub release.

---

## Phase 2 - Final Release

### 1. Copy the auto-generated changelog from GitHub

After the RC release is published, GitHub auto-generates release notes.
Open the release on GitHub, copy the generated notes, and paste them
as a new entry at the top of [`CHANGELOG.md`](../CHANGELOG.md).

### 2. Bump the version to the final release

Stage `CHANGELOG.md`, then run `npm version release` to convert the RC to the final release, commit the changes, and create the release tag.

```sh
git add CHANGELOG.md
npm version release --force
```

### 3. Push the branch and tag

```sh
git push origin main
git push origin $(git describe --tags --abbrev=0)
```

### 4. Build & Publish

1. **GitHub Actions**: Pushing the tag triggers the [Create Release workflow](../.github/workflows/create-release.yml). It builds the multi-platform precompiled binaries, creates the GitHub release with the binary assets, and publishes the package to npm under the `latest` dist-tag.
2. **Jenkins Build (IBM i)**: On Jenkins, initiate a tag scan and kick off the build for the pushed tag. Jenkins builds the native addon on the IBM i build node and runs `.github/upload-release-asset.js` to upload the IBM i binary asset to the GitHub release.

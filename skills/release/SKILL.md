---
name: release
description: >-
  Cut a new version of the project: version number, changelog, tag. Use for
  "release", "cut a release", "release 1.2", "prepare the release", "bump the
  version", "tag a release". Carrying a fix to an older release branch is the
  backport playbook, not this one.
---

# Release

1. **Since when.** Find the last version tag and list the commits after it. If there are none,
   say so and stop.
2. **Repo procedure.** If the repository has a release script or documents its release steps
   (a `release` script in the manifest, `CONTRIBUTING`, `AGENTS.md`), follow that, then go to
   step 8.
3. **Version.** Decide it from what the commits do: a breaking change is a major version, a new
   capability a minor one, fixes alone a patch. Name the commit that decided it.
4. **Checks.** Run the project's checks on what will be released. If they fail, stop and report.
5. **Changelog and version,** on a work branch `dev/release-<version>`: a section for the
   version in the changelog's existing format, one line for each change a user would notice,
   with its ticket; internal chores are left out. Set the version everywhere the project
   states it.
6. **Pull request.** Commit, push the work branch and open the pull request, as in
   `hatsdd:finish`.
7. **Tag after the merge.** The tag belongs on the merge commit. Give the commands for it; do
   not create or push a tag, and do not publish a package, before the pull request is merged.
8. **Report:** the version and why, the changelog section, the pull request, the tag commands.

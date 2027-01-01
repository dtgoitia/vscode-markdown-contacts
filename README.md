# markdown-contacts

A VS Code extension that autocompletes contact names (e.g. `@PabloPicasso`) in Markdown files.

## Extension development

The development environment is a Nix flake. Enter it with `nix develop`, or with [direnv](https://direnv.net/) by adding `use flake` to `.envrc`. It provides Node and installs the git hooks, which format, lint and type-check what you commit.

- Install dependencies and run the type check and the tests:

  ```sh
  npm ci
  npm test
  ```

- Run every pre-commit hook on the whole repository, in a sandbox: `nix flake check`.

- Debug the extension: press `F5` in VS Code with a launch configuration of type `extensionHost` that runs `npm run build` first, then open a Markdown file in the window it opens.

### Install a local build

```sh
scripts/install-extension.sh
```

It bundles and packages the extension as a `.vsix` in a temporary directory, and installs it into VS Code, replacing any copy already installed. The version doesn't need a bump. Then reload VS Code (**Developer: Reload Window**).

It installs with `code-insiders` if it's on `PATH`, otherwise with `code`. To use another VS Code CLI, set `MARKDOWN_CONTACTS_CLI` to its name or path.

### Publish

1. Bump the version, update `CHANGELOG.md` and create the release commit with `prepare_release patch` (or `minor`, `major`). `prepare_release` is a personal script that isn't part of this repository.

1. Push `master`. A pre-push hook checks that `CHANGELOG.md` matches the git history; it also needs `prepare_release`.

1. [CI](https://github.com/dtgoitia/vscode-markdown-contacts/actions/) tests the extension and publishes it to the [marketplace](https://marketplace.visualstudio.com/items?itemName=dtgoitia.markdown-contacts). If that version is already published, it skips publishing.

CI authenticates with [Trusted Publishing][1] (OIDC), so there is no token to store or renew. It relies on a policy in the [Marketplace publisher page](https://marketplace.visualstudio.com/manage), under **Trusted Publishing**, with these values:

| Field            | Value                      |
| ---------------- | -------------------------- |
| Repository owner | `dtgoitia`                 |
| Repository       | `vscode-markdown-contacts` |
| Workflow         | `publish.yml`              |
| Environment      | (empty)                    |

Renaming the repository or the workflow file breaks publishing until the policy is updated.

To publish by hand instead (avoid it when possible), set `VSCE_PAT` to a personal access token and run `npm run publish`. Azure DevOps retires global tokens on 2027-01-27.

## Features

...

## Requirements

...

## Extension Settings

In the global settings (optional):

```json
{
  "markdown-contacts.globalNames": ["GlobalName_A", "GlobalName_B"]
}
```

In the workspace settings (optional):

```json
{
  "markdown-contacts.workspaceNames": ["NameA", "NameB"]
}
```

Reload VSCode when you change the list of names in the extension settings.

## Known Issues

...

<!-- External references -->

[1]: https://code.visualstudio.com/api/working-with-extensions/publishing-extension "VSCode. Publishing extensions"

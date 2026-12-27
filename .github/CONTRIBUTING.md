# Contributing to This Project

Thank you for your interest in contributing! This document outlines the process for contributing to our project.

## Getting Started

1. Fork the repository
2. Create a new branch for your feature or bug fix: `git checkout -b feature/your-feature-name`
3. Make your changes
4. Test your changes thoroughly
5. Commit your changes with clear, descriptive commit messages
6. Push to your fork
7. Submit a Pull Request

## Pull Request Guidelines

- Ensure your PR addresses a specific issue or adds value to the project
- Include a clear description of the changes
- Keep changes focused and atomic
- Follow existing code style and conventions
- Include tests if applicable
- Update documentation as needed

## Changesets

Releases are managed with [Changesets](https://changesets.dev). If your change affects what users of the package get (rules, configs, fixes), add a changeset to your PR:

```sh
bun run changeset
```

Pick the bump type (patch, minor, major) and write a short summary; it ends up in the changelog. Commit the generated file in `.changeset/`. Changes to tests, docs or tooling don't need one.

Once changesets land on `main`, a "Version Packages" PR is opened automatically. Merging it bumps the version, updates `CHANGELOG.md` and publishes to npm.

## Code Style

- Follow the existing code formatting in the project (run `bun run format`, which uses oxfmt)
- Write clear, self-documenting code
- Add comments only when necessary to explain complex logic
- Use meaningful variable and function names

## Reporting Issues

- Use the GitHub issue tracker
- Check if the issue already exists before creating a new one
- Provide a clear description of the issue
- Include steps to reproduce if applicable
- Add relevant labels

## Questions or Need Help?

Feel free to open an issue for questions or join our discussions. We're here to help!

## Code of Conduct

Please note that this project follows a Code of Conduct. By participating, you are expected to uphold this code.

Thank you for contributing!

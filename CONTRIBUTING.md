# Contributing to StudyFlow

Thank you for contributing to StudyFlow!

## Development Workflow

1. Install Node.js 22+ and Rust (with MSVC Build Tools or MSYS2 UCRT64 GNU toolchain on Windows).
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Run typechecking, automated SQLite integration tests, and production bundle verification before opening a pull request:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## Commit Style

Follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat(scope): ...` for new features
- `fix(scope): ...` for bug fixes
- `refactor(scope): ...` for modular restructuring
- `test(scope): ...` for automated test coverage
- `docs: ...` for documentation updates

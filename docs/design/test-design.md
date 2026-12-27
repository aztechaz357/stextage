# Test design — Stextage

**English** | [日本語](test-design.ja.md)

## 1. Purpose

Automated tests check again and again that the specifications in the [Requirements](../../spec/generated/requirements-spec.md) are met. This document decides what is checked where and how. Each test is listed in [Test cases](../../spec/generated/test-spec.md).

## 2. Test levels and scope

```mermaid
flowchart LR
    SA["Static checks SA<br>layers, constants in the specifications"] --> UT["Component tests UT<br>calculations without a screen"]
    UT --> ST["System tests ST<br>use in Chrome"]
    ST --> M["Checks by hand<br>what cannot be automated"]
```

| Level | Target | Errors to find | Place |
|---|---|---|---|
| Component tests (`UT-`) | `core`, the parts of `app` that do not use the screen, and the document tools | Wrong parsing, layout or camera calculations | `*.test.ts` next to the target, and `tests/trace/` |
| System tests (`ST-`) | The whole app and the exported HTML | Wrong behavior when used, and parts that do not fit together | `tests/e2e/`, `tests/vscode/` (in the real VS Code) |
| Static checks (`SA-`, not a test level) | Source code | Forbidden dependencies, and constants that differ between the specifications and the code | `tests/static/` |

### 2.1 What cannot be checked automatically

- Whether it is easy to see and pleasant to use. Look at the screen after a change
- Smoothness (frames per second). It depends on how busy the computer is, so it does not decide pass or fail
- How drawing feels on a real pen tablet. Pressure is tested by sending it with Chrome's developer commands
- Browsers other than Chrome, Mac, and touch
- How text and the laser look on a projector

## 3. Test environment

| Target | What is used |
|---|---|
| Browser | The installed Chrome at 1280×720, in Japanese. `ST-LANG-01` uses English and French |
| App | Built in the same way as the published one, including its CSP |
| Mermaid and the Markdown parser | The real ones |
| Dropping files | Real files, dropped with a Chrome developer command |
| File dialog | Not used. The chosen file is given directly to the input |

## 4. Techniques

| Technique | Where | ID |
|---|---|---|
| Properties | No overlap for 1 to 30 `##` scenes. The place under the pointer does not move when zooming | UT-LAYOUT, UT-FREE |
| Boundaries | First and last scenes, zoom limits, blocks taller than a page | ST-MOVE-04, UT-FREE, UT-PAGINATE |
| State transitions | Going between the order, the overview and free movement | ST-FREE-03, ST-MOVE-05, ST-SPOT-04 |
| Bad input | Documents with scripts, diagrams that cannot be drawn, missing images, empty documents | ST-CONTENT-01 to 03, ST-LANG-01 |
| Watching the network | Records all requests from opening to exporting, and also tries to send something to see that it is blocked | ST-PRIVACY-02 |

### 4.1 Tests that depend on time

During a movement, the tests check that it passes through at least four places on the way, not where it is at a given moment. This keeps the result the same on a busy computer.

## 5. Procedure and pass criteria

1. Write a failing test first, see it fail, and then write the code.
2. Give specifications a `SPEC-` number and tests a `UT-`, `ST-` or `SA-` number, and link them with `// @verifies` in the code.
3. For every PR, GitHub Actions runs the checks, types, all tests and the traceability check, and builds the site.

To pass, every test must succeed and the traceability check must report 0 problems. Coverage is used to look for places that are not checked. There is no target number.

import assert from "node:assert/strict"
import test from "node:test"
import {
  assertTypeScriptProject,
  createProject,
  readProjectFile,
  removeProject,
  runCli,
} from "./helpers/cli.js"

test("converts explicit return, type predicate, and never return types", (t) => {
  const projectDir = createProject({
    "sample.ts": `export function isStringArray(arr: unknown[]): arr is string[] {
  return arr.every((item) => typeof item === "string")
}

export function assertNever(x: never): never {
  throw new Error(\`Unexpected value: \${String(x)}\`)
}
`,
  })
  t.after(() => removeProject(projectDir))

  runCli(projectDir)

  assert.equal(
    readProjectFile(projectDir, "sample.ts"),
    `export const isStringArray = (arr: unknown[]): arr is string[] => {
  return arr.every((item) => typeof item === "string")
}

export const assertNever = (x: never): never => {
  throw new Error(\`Unexpected value: \${String(x)}\`)
}
`,
  )
  assertTypeScriptProject(projectDir)
})

test("converts an inferred return type with a method that queries a local generic method", (t) => {
  const source = `export type Runner = ReturnType<typeof createRunner>
export { createRunner as runner }

export function createRunner() {
  const task = { run<T>(callback: () => T): T { return callback() } }
  return {
    run<T>(callback: Parameters<typeof task.run<T>>[0]) {
      return task.run(callback)
    },
  }
}
`
  const projectDir = createProject({ "sample.ts": source })
  t.after(() => removeProject(projectDir))

  runCli(projectDir)

  assert.equal(
    readProjectFile(projectDir, "sample.ts"),
    source.replace("export function createRunner() {", "export const createRunner = () => {"),
  )
  assertTypeScriptProject(projectDir)
})

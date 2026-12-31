---
name: test-driven-development
description: "Use when implementing a feature or behavior change (strict test-first), or a bugfix where the user wants a regression test: red, green, refactor."
---

# Test-Driven Development (TDD)

## Overview

Write the test first. Watch it fail. Write minimal code to pass.

**Core principle:** if you didn't watch the test fail, you don't know whether it tests the right thing.

## When to Use

- **New features and behavior changes: strict.** No production code before a failing test exists for it. If code got written first, don't retrofit a test to it: write the test from the expected behavior, watch it fail against a clean slate (stash or comment out the draft), then bring the code back to make it pass.
- **Bug fixes:** propose the regression test once, since it is the cheapest proof the bug is gone. If the user declines, fix without it.
- **Refactoring:** run the existing tests before and after; add one only where the behavior isn't covered.
- **Skip:** throwaway prototypes, generated code, configuration files.

## Red-Green-Refactor

```dot
digraph tdd_cycle {
    rankdir=LR;
    list [label="LIST\nBehaviors to cover", shape=box];
    red [label="RED\nWrite failing test", shape=box, style=filled, fillcolor="#ffcccc"];
    verify_red [label="Verify fails\ncorrectly", shape=diamond];
    green [label="GREEN\nMinimal code", shape=box, style=filled, fillcolor="#ccffcc"];
    verify_green [label="Verify passes\nAll green", shape=diamond];
    refactor [label="REFACTOR\nClean up", shape=box, style=filled, fillcolor="#ccccff"];
    next [label="List empty?", shape=diamond];
    done [label="Done", shape=ellipse];

    list -> red;
    red -> verify_red;
    verify_red -> green [label="yes"];
    verify_red -> red [label="wrong\nfailure"];
    green -> verify_green;
    verify_green -> refactor [label="yes"];
    verify_green -> green [label="no"];
    refactor -> verify_green [label="stay\ngreen"];
    verify_green -> next;
    next -> red [label="no"];
    next -> done [label="yes"];
}
```

### LIST - Behaviors to Cover

Before any code, write the test list: every behavior the change should have, one line each (main case, edge cases, errors, existing behavior that must survive). Behaviors only; how the code works inside is decided at REFACTOR.

Turn exactly one item into a test at a time, because the first green often changes what the others should look like. Anything discovered on the way (a missed case, a cleanup) goes on the list, not into the current test.

Pick the item that needs the smallest change to the code.

### RED - Write Failing Test

Write one minimal test for the item you picked.

<Good>
```typescript
test('retries failed operations 3 times', async () => {
  let attempts = 0;
  const operation = () => {
    attempts++;
    if (attempts < 3) throw new Error('fail');
    return 'success';
  };

  const result = await retryOperation(operation);

  expect(result).toBe('success');
  expect(attempts).toBe(3);
});
```
Clear name, tests real behavior, one thing
</Good>

<Bad>
```typescript
test('retry works', async () => {
  const mock = jest.fn()
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce('success');
  await retryOperation(mock);
  expect(mock).toHaveBeenCalledTimes(3);
});
```
Vague name, tests mock not code
</Bad>

**Requirements:**
- One behavior
- Clear name
- Real code (no mocks unless unavoidable)
- Expected value worked out from the requirement, before running the code. Pasted from the output, it validates the bug too

### Verify RED - Watch It Fail

**MANDATORY. Never skip.**

```bash
npm test path/to/test.test.ts
```

Confirm:
- Test fails (not errors)
- Failure message is expected
- Fails because feature missing (not typos)

**Test passes?** You're testing existing behavior. Fix test.

**Test errors?** Fix error, re-run until it fails correctly.

### GREEN - Minimal Code

Pass the test with the smallest transformation that works (Transformation Priority Premise), in this order of preference:

1. return a constant
2. replace the constant with a variable or argument
3. add a condition
4. turn a value into a collection, a condition into a loop
5. call a new function or algorithm
6. reassign a variable, add another `else if` / `case`

The order is a heuristic: when the general solution is obvious and short, write it directly. When the test forces a big jump, a simpler test is probably missing: see When Stuck.

Each new test should make the code more general. One more `if` per test means the code is copying the tests.

<Good>
```typescript
async function retryOperation<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 3; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === 2) throw e;
    }
  }
  throw new Error('unreachable');
}
```
Just enough to pass
</Good>

<Bad>
```typescript
async function retryOperation<T>(
  fn: () => Promise<T>,
  options?: {
    maxRetries?: number;
    backoff?: 'linear' | 'exponential';
    onRetry?: (attempt: number) => void;
  }
): Promise<T> {
  // YAGNI
}
```
Over-engineered
</Bad>

Stop at green. Cleanup waits for REFACTOR, even in the lines you just wrote; new ideas go on the list.

### Verify GREEN - Watch It Pass

**MANDATORY.**

```bash
npm test path/to/test.test.ts
```

Confirm:
- Test passes
- Other tests still pass
- Output pristine (no errors, warnings)

**Test fails?** Fix code, not test.

**Other tests fail?** Fix now.

### REFACTOR - Clean Up

After green only:
- Remove duplication
- Improve names
- Extract helpers
- Refactor the tests too: rewrite or merge any test tied to one function, so each describes a behavior

Keep tests green. Don't add behavior.

### Repeat

Cross the item off, pick the next one. Done when the list is empty.

## Good Tests

| Quality | Good | Bad |
|---------|------|-----|
| **Minimal** | One thing. "and" in name? Split it. | `test('validates email and domain and whitespace')` |
| **Clear** | Name describes behavior | `test('test1')` |
| **Shows intent** | Demonstrates desired API | Obscures what code should do |

## Why Order Matters

A test written after the code passes immediately, so nothing shows it can fail. It also describes what was built ("what does this do?") instead of what was required ("what should this do?"), and it covers the edge cases you remembered.

Code already written before its test, or checked by hand, is a draft: follow the first rule of When to Use. The time spent on it is gone either way.

## Example: Bug Fix

**Bug:** Empty email accepted

**RED**
```typescript
test('rejects empty email', async () => {
  const result = await submitForm({ email: '' });
  expect(result.error).toBe('Email required');
});
```

**Verify RED**
```bash
$ npm test
FAIL: expected 'Email required', got undefined
```

**GREEN**
```typescript
function submitForm(data: FormData) {
  if (!data.email?.trim()) {
    return { error: 'Email required' };
  }
  // ...
}
```

**Verify GREEN**
```bash
$ npm test
PASS
```

**REFACTOR**
Extract validation for multiple fields if needed.

## Verification Checklist

Before marking work complete:

- [ ] Test list empty: every behavior on it has a test (a test targets a behavior, not a function or class)
- [ ] Watched each test fail before implementing
- [ ] Each test failed for expected reason (feature missing, not typo)
- [ ] Wrote minimal code to pass each test
- [ ] All tests pass
- [ ] Output pristine (no errors, warnings)
- [ ] Tests use real code (mocks only if unavoidable)
- [ ] Edge cases and errors covered

Can't check all boxes? You skipped TDD. Start over.

## When Stuck

| Problem | Solution |
|---------|----------|
| Don't know how to test | Write wished-for API. Write assertion first. Ask your human partner. |
| Test too complicated | Design too complicated. Simplify interface. |
| Must mock everything | Code too coupled. Use dependency injection. |
| Test setup huge | Extract helpers. Still complex? Simplify design. |
| Next test forces a rewrite of the algorithm | Wrong test order. Set the test aside and pass a simpler one first. Still stuck? Back up to the last test that left another path open, and take it. |
| Behavior is simple but the existing structure is in the way | Mikado Method, below. |

### Mikado: prepare the ground first

1. Commit or stash everything else. The new test becomes the goal: set it aside so the suite is green.
2. Try the change. Note what breaks: those are the prerequisites.
3. Revert your attempt, and only your attempt.
4. Do a prerequisite that has none of its own, tests green. If it breaks things too, note its prerequisites and revert again.
5. When the prerequisites are done, bring the test back. It should pass with little code.

A prerequisite that keeps behavior the same relies on the existing tests; one that changes behavior gets its own red. Cleanup that doesn't unblock the goal stays out. Committing and stashing follow the user's git rules: ask if they require it.

## Testing Anti-Patterns

When adding mocks or test utilities, read @testing-anti-patterns.md to avoid common pitfalls:
- Testing mock behavior instead of real behavior
- Adding test-only methods to production classes
- Mocking without understanding dependencies

## Final Rule

For a feature, the test exists and failed before the production code. Otherwise it is not TDD.

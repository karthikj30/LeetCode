# LeetCode Solutions

My accepted LeetCode solutions in Python, C, C++ and Java, synced with LeetHub.

<!-- ARCH-OVERVIEW:START -->
## 🏗️ Architecture at a Glance

My LeetCode solutions, synced automatically from LeetCode. Each folder holds the problem statement (`README.md`) and my accepted solution.

### Architecture diagram

```mermaid
flowchart LR
    LC["LeetCode submission (accepted)"] --> SYNC["Auto-sync to GitHub"]
    SYNC --> F["NNNN-problem-name/<br/>README.md + solution file"]
    F --> PY["Python"] & C["C"] & CPP["C++"] & JV["Java"]
```

### Basic workflow

1. Solve a problem on LeetCode.
2. The accepted solution and its problem statement are pushed to a folder named after the problem number and title.
3. Each folder can be read on its own.

### Tech stack

| Area | Languages |
|---|---|
| Solutions | Python, C, C++, Java |

### Algorithms used

| # | Problem | Approach | Time |
|---|---|---|---|
| 0001 | [Two Sum](0001-two-sum) | Brute-force pair search (C) | O(n²) |
| 0136 | [Single Number](0136-single-number) | XOR of all numbers | O(n) |
| 0153 | [Find Minimum in Rotated Sorted Array](0153-find-minimum-in-rotated-sorted-array) | Sort and take the first element (C++) | O(n log n) |
| 0217 | [Contains Duplicate](0217-contains-duplicate) | Hash set size check | O(n) |
| 0268 | [Missing Number](0268-missing-number) | Gauss sum formula | O(n) |
| 0344 | [Reverse String](0344-reverse-string) | In-place slice reversal | O(n) |
| 1929 | [Concatenation of Array](1929-concatenation-of-array) | List concatenation | O(n) |
| 3658 | [GCD of Odd and Even Sums](3658-gcd-of-odd-and-even-sums) | Math: the GCD is always `n` (Java) | O(1) |
<!-- ARCH-OVERVIEW:END -->

## DSA Easy

[`dsa-app`](dsa-app) is a web app to learn DSA in Python from zero: a 30-day plan, easy lessons, step-by-step animations, practice questions and four PDF books.

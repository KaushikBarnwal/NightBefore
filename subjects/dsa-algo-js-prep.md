---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 440
---

# ⚡ Algorithm Design & Problem-Solving Patterns in JavaScript / TS

## 1. Two Pointers, Sliding Window & Prefix Sums
### Opposite-Direction Two Pointers (Inward Convergence)
- **Convergence Principle**: Pointers initialize at boundaries (`0` and `N - 1`), converging inward based on monotonic conditions
- **Two Sum II - Input Array Is Sorted (LeetCode 167)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function twoSumSorted(numbers, target) {
    let left = 0, right = numbers.length - 1;
    while (left < right) {
      const s = numbers[left] + numbers[right];
      // [KEY IDEA] Inward convergence based on target comparison:
      if (s === target) return [left + 1, right + 1];  // 1-based index
      else if (s < target) [hl]left++;[/hl]  // Need larger sum
      else [hl]right--;[/hl]                // Need smaller sum
    }
    return [-1, -1];
  }
  ```
- **Container With Most Water (LeetCode 11)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function maxArea(height) {
    let left = 0, right = height.length - 1, maxWater = 0;
    while (left < right) {
      const h = Math.min(height[left], height[right]);
      maxWater = Math.max(maxWater, h * (right - left));
      // [KEY IDEA] Greedy bottleneck elimination: always advance the shorter pillar:
      if (height[left] < height[right]) [hl]left++;[/hl]
      else [hl]right--;[/hl]
    }
    return maxWater;
  }
  ```
- **3-Sum Problem (LeetCode 15)**: $\mathcal{O}(N^2)$ Time | $\mathcal{O}(1)$ Extra Space
  ```js
  function threeSum(nums) {
    // [KEY IDEA] Default .sort() is lexicographic! Always pass numeric comparator (a, b) => a - b:
    nums.sort((a, b) => a - b);
    const result = [], n = nums.length;
    for (let i = 0; i < n - 2; i++) {
      if (nums[i] > 0) break;
      if (i > 0 && nums[i] === nums[i - 1]) continue;
      let left = i + 1, right = n - 1;
      while (left < right) {
        const s = nums[i] + nums[left] + nums[right];
        if (s === 0) {
          result.push([nums[i], nums[left], nums[right]]);
          while (left < right && nums[left] === nums[left + 1]) left++;
          while (left < right && nums[right] === nums[right - 1]) right--;
          left++; right--;
        } else if (s < 0) left++;
        else right--;
      }
    }
    return result;
  }
  ```
- **Valid Palindrome with Alphanumeric Filtering (LeetCode 125)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function isPalindrome(s) {
    const isAlnum = (ch) => /[a-z0-9]/i.test(ch);
    let left = 0, right = s.length - 1;
    while (left < right) {
      // [KEY IDEA] Skip non-alphanumeric chars dynamically:
      while (left < right && !isAlnum(s[left])) left++;
      while (left < right && !isAlnum(s[right])) right--;
      if (s[left].toLowerCase() !== s[right].toLowerCase()) return false;
      left++; right--;
    }
    return true;
  }
  ```
### Same-Direction Fast & Slow Pointers (Runner Pattern)
- **In-Place Array Deduplication (LeetCode 26)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function removeDuplicates(nums) {
    if (nums.length === 0) return 0;
    let slow = 0;
    for (let fast = 1; fast < nums.length; fast++) {
      // [KEY IDEA] Fast runner writes to slow pointer only on distinct element discovery:
      if (nums[fast] !== nums[slow]) {
        slow++;
        nums[slow] = nums[fast];
      }
    }
    return slow + 1;
  }
  ```
### Fixed & Dynamic Sliding Window
- **Fixed-Size Sliding Window**: Max sum subarray of size $K$: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function maxSubarraySumFixed(nums, k) {
    let windowSum = 0, maxSum = -Infinity;
    for (let i = 0; i < nums.length; i++) {
      windowSum += nums[i];
      if (i >= k - 1) {
        maxSum = Math.max(maxSum, windowSum);
        // [KEY IDEA] Discard leftmost element as window slides:
        windowSum -= [hl]nums[i - k + 1][/hl];
      }
    }
    return maxSum;
  }
  ```
- **Dynamic Variable Window (LeetCode 3 - Longest Substring Without Repeating)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(\min(N, M))$ Space
  ```js
  function lengthOfLongestSubstring(s) {
    const lastIndex = new Map();
    let maxLen = 0, left = 0;
    for (let right = 0; right < s.length; right++) {
      const c = s[right];
      // [KEY IDEA] Jump left pointer past previous occurrence of duplicate:
      if (lastIndex.has(c) && lastIndex.get(c) >= left) {
        left = [hl]lastIndex.get(c) + 1[/hl];
      }
      lastIndex.set(c, right);
      maxLen = Math.max(maxLen, right - left + 1);
    }
    return maxLen;
  }
  ```
- **Minimum Size Subarray Sum (LeetCode 209)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function minSubArrayLen(target, nums) {
    let left = 0, s = 0, minLen = Infinity;
    for (let right = 0; right < nums.length; right++) {
      s += nums[right];
      // [KEY IDEA] Shrink window from left while target sum is satisfied:
      while (s >= target) {
        minLen = Math.min(minLen, right - left + 1);
        s -= [hl]nums[left][/hl];
        left++;
      }
    }
    return minLen === Infinity ? 0 : minLen;
  }
  ```
### Prefix Sums & Difference Arrays
- **Subarray Sum Equals K (LeetCode 560)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function subarraySum(nums, k) {
    const freq = new Map([[0, 1]]);
    let count = 0, prefixSum = 0;
    for (const num of nums) {
      prefixSum += num;
      // [KEY IDEA] If (prefixSum - k) seen before, a valid subarray exists:
      count += freq.get([hl]prefixSum - k[/hl]) || 0;
      freq.set(prefixSum, (freq.get(prefixSum) || 0) + 1);
    }
    return count;
  }
  ```
- **2D Matrix Range Sum Query (LeetCode 304 - Inclusion-Exclusion)**: $\mathcal{O}(1)$ Query | $\mathcal{O}(M \times N)$ Space
  ```js
  class NumMatrix {
    constructor(matrix) {
      const m = matrix.length, n = m ? matrix[0].length : 0;
      this.p = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let r = 0; r < m; r++)
        for (let c = 0; c < n; c++)
          this.p[r + 1][c + 1] = matrix[r][c] + this.p[r][c + 1] + this.p[r + 1][c] - this.p[r][c];
    }
    // [KEY IDEA] 2D Inclusion-Exclusion formula for O(1) rectangular query:
    sumRegion(r1, c1, r2, c2) {
      return this.p[r2 + 1][c2 + 1] - this.p[r1][c2 + 1] - this.p[r2 + 1][c1] + this.p[r1][c1];
    }
  }
  ```
- **Difference Array (Range Updates in $\mathcal{O}(1)$)**: $\mathcal{O}(N + Q)$ Time | $\mathcal{O}(N)$ Space
  ```js
  class DifferenceArray {
    constructor(nums) {
      this.diff = [nums[0]];
      for (let i = 1; i < nums.length; i++) this.diff.push(nums[i] - nums[i - 1]);
    }
    // [KEY IDEA] O(1) boundary updates: add at L, subtract at R + 1:
    update(i, j, val) {
      this.diff[i] += val;
      if (j + 1 < this.diff.length) this.diff[j + 1] -= val;
    }
    result() {
      const res = [this.diff[0]];
      for (let i = 1; i < this.diff.length; i++) res.push(res[i - 1] + this.diff[i]);
      return res;
    }
  }
  ```

## 2. Searching, Sorting & Divide-and-Conquer
### Binary Search on Monotonic Predicates (Search on Answer)
- **Universal Predicate Framework**: Map candidate space to $[\text{low}, \text{high}]$ and binary search for boundary
- **Capacity To Ship Packages Within D Days (LeetCode 1011)**: $\mathcal{O}(N \log(\sum W))$ Time | $\mathcal{O}(1)$ Space
  ```js
  function shipWithinDays(weights, days) {
    const canShip = (cap) => {
      let needed = 1, load = 0;
      for (const w of weights) {
        if (load + w > cap) { needed++; load = 0; }
        load += w;
      }
      return needed <= days;
    };
    let low = Math.max(...weights);
    let high = weights.reduce((a, b) => a + b, 0);
    let ans = high;
    while (low <= high) {
      const mid = low + ((high - low) >> 1);
      // [KEY IDEA] Feasible mid found: record answer and try smaller capacity:
      if (canShip(mid)) { [hl]ans = mid; high = mid - 1;[/hl] }
      else { [hl]low = mid + 1;[/hl] }
    }
    return ans;
  }
  ```
- **Koko Eating Bananas (LeetCode 875)**: $\mathcal{O}(N \log(\max P))$ Time | $\mathcal{O}(1)$ Space
  ```js
  function minEatingSpeed(piles, h) {
    let low = 1, high = Math.max(...piles), speed = high;
    while (low <= high) {
      const mid = low + ((high - low) >> 1);
      // [KEY IDEA] Ceil division for eating speed hours: Math.ceil(p / mid):
      let totalHours = 0;
      for (const p of piles) totalHours += Math.ceil(p / mid);
      if (totalHours <= h) { speed = mid; high = mid - 1; }
      else low = mid + 1;
    }
    return speed;
  }
  ```
### Divide and Conquer: MergeSort & 3-Way QuickSort
- **Merge Sort (Stable Sorting)**: $\mathcal{O}(N \log N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function mergeSort(arr, l = 0, r = arr.length - 1) {
    if (l >= r) return;
    const mid = l + ((r - l) >> 1);
    mergeSort(arr, l, mid);
    mergeSort(arr, mid + 1, r);
    // [KEY IDEA] Merge two sorted halves; <= retains original order (stable):
    const temp = [];
    let i = l, j = mid + 1;
    while (i <= mid && j <= r) {
      if (arr[i] <= arr[j]) temp.push(arr[i++]);
      else temp.push(arr[j++]);
    }
    while (i <= mid) temp.push(arr[i++]);
    while (j <= r) temp.push(arr[j++]);
    for (let k = 0; k < temp.length; k++) arr[l + k] = temp[k];
  }
  ```
- **QuickSort with 3-Way Dutch National Flag Partitioning**: $\mathcal{O}(N \log N)$ Avg Time | $\mathcal{O}(\log N)$ Stack Space
  ```js
  function quickSort3Way(arr, l = 0, r = arr.length - 1) {
    if (l >= r) return;
    let lt = l, gt = r, i = l + 1;
    const pivot = arr[l];
    // [KEY IDEA] 3-Way Dutch National Flag: partition into < pivot, == pivot, > pivot:
    while (i <= gt) {
      if (arr[i] < pivot) { [arr[lt], arr[i]] = [arr[i], arr[lt]]; lt++; i++; }
      else if (arr[i] > pivot) { [arr[i], arr[gt]] = [arr[gt], arr[i]]; gt--; }
      else i++;
    }
    quickSort3Way(arr, l, lt - 1);
    quickSort3Way(arr, gt + 1, r);
  }
  ```
- **Quickselect (K-th Largest Element - LeetCode 215)**: Average $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function findKthLargest(nums, k) {
    const target = nums.length - k;
    let left = 0, right = nums.length - 1;
    while (left <= right) {
      const pivot = nums[right];
      let pIdx = left;
      for (let i = left; i < right; i++) {
        if (nums[i] <= pivot) { [nums[i], nums[pIdx]] = [nums[pIdx], nums[i]]; pIdx++; }
      }
      [nums[pIdx], nums[right]] = [nums[right], nums[pIdx]];
      // [KEY IDEA] Quickselect: only recurse into partition containing target rank:
      if (pIdx === target) return nums[pIdx];
      else if (pIdx < target) left = pIdx + 1;
      else right = pIdx - 1;
    }
    return -1;
  }
  ```
### Non-Comparison Sorting: Counting & Radix Sort
- **Counting Sort**: $\mathcal{O}(N + K)$ Time | $\mathcal{O}(K)$ Space ($K$ = value range)
  ```js
  function countingSort(arr, minV, maxV) {
    const count = new Array(maxV - minV + 1).fill(0);
    // [KEY IDEA] Shift values by minV offset to handle non-zero based integers:
    for (const x of arr) count[x - minV]++;
    let idx = 0;
    for (let i = 0; i < count.length; i++) {
      for (let c = 0; c < count[i]; c++) arr[idx++] = i + minV;
    }
  }
  ```
- **Radix Sort (LSD for Non-Negative Integers)**: $\mathcal{O}(D \times (N + B))$ Time | $\mathcal{O}(N + B)$ Space
  ```js
  function radixSort(arr) {
    if (arr.length === 0) return;
    const mx = Math.max(...arr);
    for (let exp = 1; Math.floor(mx / exp) > 0; exp *= 10) {
      const output = new Array(arr.length), count = new Array(10).fill(0);
      for (const x of arr) count[Math.floor(x / exp) % 10]++;
      for (let i = 1; i < 10; i++) count[i] += count[i - 1];
      for (let i = arr.length - 1; i >= 0; i--) {
        // [KEY IDEA] Stable LSD sorting by digit bucket: Math.floor(arr[i] / exp) % 10:
        const d = Math.floor(arr[i] / exp) % 10;
        output[--count[d]] = arr[i];
      }
      for (let i = 0; i < arr.length; i++) arr[i] = output[i];
    }
  }
  ```

## 3. Recursion & Backtracking Mastery
### The Universal Backtracking Framework
- **State Machine Lifecycle**:
  - `1. Base Case`: Target state reached $\rightarrow$ clone/record solution (`[...path]`)
  - `2. Explore Choices`: Loop through candidates
  - `3. Choose & Prune`: Apply candidate + validate constraints
  - `4. Recurse`: Move to next depth level
  - `5. Unchoose (Backtrack)`: `path.pop()` to restore caller context
### Subsets & Combinations (LeetCode 78, 90, 39)
- **Subsets with Duplicates (LeetCode 90)**: $\mathcal{O}(2^N)$ Time | $\mathcal{O}(N)$ Stack Space
  ```js
  function subsetsWithDup(nums) {
    nums.sort((a, b) => a - b);
    const res = [];
    const backtrack = (start, path) => {
      res.push([...path]);
      for (let i = start; i < nums.length; i++) {
        // [KEY IDEA] Skip duplicate choices at the same recursion depth:
        if (i > start && nums[i] === nums[i - 1]) continue;
        path.push(nums[i]);      // 1. Choose
        backtrack(i + 1, path);  // 2. Recurse
        path.pop();              // 3. Unchoose (Backtrack)
      }
    };
    backtrack(0, []);
    return res;
  }
  ```
- **Combination Sum (Unlimited Reuse - LeetCode 39)**: $\mathcal{O}(2^{\text{target}})$ Time | $\mathcal{O}(\frac{\text{target}}{\min})$ Space
  ```js
  function combinationSum(candidates, target) {
    candidates.sort((a, b) => a - b);
    const res = [];
    const backtrack = (start, remain, path) => {
      if (remain === 0) { res.push([...path]); return; }
      for (let i = start; i < candidates.length; i++) {
        if (candidates[i] > remain) break;
        path.push(candidates[i]);
        // [KEY IDEA] Pass 'i' instead of 'i + 1' to allow unlimited reuse of candidate:
        backtrack(i, remain - candidates[i], path);
        path.pop();
      }
    };
    backtrack(0, target, []);
    return res;
  }
  ```
### Permutations (LeetCode 46)
- **Permutations with Boolean Used Array**: $\mathcal{O}(N! \times N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function permute(nums) {
    const res = [], used = new Array(nums.length).fill(false);
    const backtrack = (path) => {
      if (path.length === nums.length) { res.push([...path]); return; }
      for (let i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        // [KEY IDEA] Boolean array tracks visited elements in current path:
        used[i] = true; path.push(nums[i]);
        backtrack(path);
        used[i] = false; path.pop();
      }
    };
    backtrack([]);
    return res;
  }
  ```
### 2D Grid & Constraint Backtracking: Word Search, N-Queens, Sudoku
- **Word Search in 2D Board (LeetCode 79)**: $\mathcal{O}(M \times N \times 3^L)$ Time | $\mathcal{O}(L)$ Space
  ```js
  function exist(board, word) {
    const m = board.length, n = board[0].length;
    const dfs = (r, c, idx) => {
      if (idx === word.length) return true;
      if (r < 0 || r >= m || c < 0 || c >= n || board[r][c] !== word[idx]) return false;
      const temp = board[r][c];
      // [KEY IDEA] In-place grid marking and state restoration (Backtrack):
      board[r][c] = '#';
      const found = dfs(r+1, c, idx+1) || dfs(r-1, c, idx+1)
                 || dfs(r, c+1, idx+1) || dfs(r, c-1, idx+1);
      board[r][c] = temp;
      return found;
    };
    for (let r = 0; r < m; r++)
      for (let c = 0; c < n; c++)
        if (dfs(r, c, 0)) return true;
    return false;
  }
  ```
- **N-Queens Solver (LeetCode 51)**: $\mathcal{O}(N!)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function solveNQueens(n) {
    const cols = new Set(), d1 = new Set(), d2 = new Set(), res = [];
    const board = Array.from({ length: n }, () => new Array(n).fill('.'));
    const backtrack = (r) => {
      if (r === n) { res.push(board.map((row) => row.join(''))); return; }
      for (let c = 0; c < n; c++) {
        // [KEY IDEA] 3-way conflict check: column, diagonal (r-c), anti-diagonal (r+c):
        if (cols.has(c) || [hl]d1.has(r - c) || d2.has(r + c)[/hl]) continue;
        board[r][c] = 'Q'; cols.add(c); d1.add(r - c); d2.add(r + c);
        backtrack(r + 1);
        board[r][c] = '.'; cols.delete(c); d1.delete(r - c); d2.delete(r + c);
      }
    };
    backtrack(0);
    return res;
  }
  ```
- **Sudoku Solver (LeetCode 37)**: $\mathcal{O}(9^M)$ Time ($M$ = empty cells) | $\mathcal{O}(1)$ Extra Space
  ```js
  function solveSudoku(board) {
    const isValid = (r, c, val) => {
      for (let i = 0; i < 9; i++) {
        if (board[r][i] === val || board[i][c] === val) return false;
        // [KEY IDEA] Validate 3x3 sub-box index mapping:
        const br = 3 * Math.floor(r / 3) + Math.floor(i / 3);
        const bc = 3 * Math.floor(c / 3) + (i % 3);
        if (board[br][bc] === val) return false;
      }
      return true;
    };
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === '.') {
          for (let d = 1; d <= 9; d++) {
            const ch = String(d);
            if (isValid(r, c, ch)) {
              board[r][c] = ch;
              if (solveSudoku(board)) return true;
              board[r][c] = '.';
            }
          }
          return false;
        }
      }
    }
    return true;
  }
  ```

## 4. Graph Traversals, Shortest Paths & Spanning Trees
### Graph Flood Fill, BFS & 0-1 BFS
- **Connected Components via Grid DFS (LeetCode 200)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(M \times N)$ Space
  ```js
  function numIslands(grid) {
    if (grid.length === 0) return 0;
    const m = grid.length, n = grid[0].length;
    let islands = 0;
    const sink = (r, c) => {
      if (r < 0 || r >= m || c < 0 || c >= n || grid[r][c] !== '1') return;
      grid[r][c] = '0';  // Sink island in-place
      sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
    };
    for (let r = 0; r < m; r++)
      for (let c = 0; c < n; c++)
        if (grid[r][c] === '1') { islands++; sink(r, c); }
    return islands;
  }
  ```
- **0-1 BFS via Double-Ended Array (or Deque)**: Shortest path on binary weights: $\mathcal{O}(V + E)$ Time | $\mathcal{O}(V)$ Space
  ```js
  function zeroOneBFS(n, adj, src, dest) {
    const dist = new Array(n).fill(Infinity);
    dist[src] = 0;
    const dq = [src];  // Note: use a pointer/linked-deque at high scale to keep O(1) push/pop
    while (dq.length > 0) {
      const u = dq.shift();
      if (u === dest) return dist[dest];
      for (const [v, wt] of adj[u]) {
        if (dist[u] + wt < dist[v]) {
          dist[v] = dist[u] + wt;
          // [KEY IDEA] 0-weight edges pushed to FRONT, 1-weight edges pushed to BACK:
          if (wt === 0) [hl]dq.unshift(v);[/hl]
          else [hl]dq.push(v);[/hl]
        }
      }
    }
    return -1;
  }
  ```
### Topological Sorting & Dependency Graphs
- **Kahn's BFS In-Degree Algorithm (LeetCode 207 - Course Schedule)**: $\mathcal{O}(V + E)$ Time | $\mathcal{O}(V)$ Space
  ```js
  function canFinish(numCourses, prerequisites) {
    const inDegree = new Array(numCourses).fill(0);
    const adj = Array.from({ length: numCourses }, () => []);
    for (const [dest, src] of prerequisites) {
      adj[src].push(dest);
      inDegree[dest]++;
    }
    const q = [];
    for (let i = 0; i < numCourses; i++) if (inDegree[i] === 0) q.push(i);
    let head = 0, resolved = 0;  // Index head avoids O(N) Array.shift()!
    while (head < q.length) {
      const u = q[head++];
      resolved++;
      for (const v of adj[u]) {
        // [KEY IDEA] Push to queue only when in-degree reaches ZERO:
        if (--inDegree[v] === 0) q.push(v);
      }
    }
    return resolved === numCourses;
  }
  ```
### Shortest Path Algorithms: Dijkstra, Bellman-Ford, Floyd-Warshall
- **Dijkstra's Single-Source Shortest Path (LeetCode 743)**: $\mathcal{O}((V + E) \log V)$ Time | $\mathcal{O}(V + E)$ Space *(JS has no built-in heap — write a tiny binary MinHeap!)*
  ```js
  class MinHeap {
    constructor() { this.h = []; }
    get size() { return this.h.length; }
    push(item) {
      this.h.push(item);
      let i = this.h.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (this.h[p][0] <= this.h[i][0]) break;
        [this.h[p], this.h[i]] = [this.h[i], this.h[p]]; i = p;
      }
    }
    pop() {
      const top = this.h[0], last = this.h.pop();
      if (this.h.length > 0) {
        this.h[0] = last;
        let i = 0;
        while (true) {
          let l = 2 * i + 1, r = 2 * i + 2, s = i;
          if (l < this.h.length && this.h[l][0] < this.h[s][0]) s = l;
          if (r < this.h.length && this.h[r][0] < this.h[s][0]) s = r;
          if (s === i) break;
          [this.h[i], this.h[s]] = [this.h[s], this.h[i]]; i = s;
        }
      }
      return top;
    }
  }
  function networkDelayTime(times, n, k) {
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const [u, v, w] of times) adj[u].push([v, w]);
    const dist = new Array(n + 1).fill(Infinity);
    dist[k] = 0;
    const pq = new MinHeap();
    pq.push([0, k]);
    while (pq.size > 0) {
      const [d, u] = pq.pop();
      if (d > dist[u]) continue;
      for (const [v, wt] of adj[u]) {
        // [KEY IDEA] Edge relaxation: update dist and push shorter candidate to Min-Heap:
        if (d + wt < dist[v]) { dist[v] = [hl]d + wt[/hl]; pq.push([[hl]dist[v][/hl], v]); }
      }
    }
    const ans = Math.max(...dist.slice(1));
    return ans === Infinity ? -1 : ans;
  }
  ```
- **Bellman-Ford (Negative Weights & Cycle Detection)**: $\mathcal{O}(V \cdot E)$ Time | $\mathcal{O}(V)$ Space
  ```js
  function bellmanFord(n, edges, src) {
    const dist = new Array(n).fill(Infinity);
    dist[src] = 0;
    for (let i = 0; i < n - 1; i++) {
      for (const [u, v, wt] of edges) {
        if (dist[u] !== Infinity && dist[u] + wt < dist[v]) dist[v] = dist[u] + wt;
      }
    }
    // [KEY IDEA] V-th relaxation cycle check: if any dist decreases, negative cycle exists:
    for (const [u, v, wt] of edges) {
      if (dist[u] !== Infinity && dist[u] + wt < dist[v])
        throw new Error('Negative cycle detected');
    }
    return dist;
  }
  ```
- **Floyd-Warshall All-Pairs Shortest Path**: $\mathcal{O}(V^3)$ Time | $\mathcal{O}(V^2)$ Space
  ```js
  function floydWarshall(dist, n) {
    // [KEY IDEA] Intermediate vertex 'k' loop must be outermost:
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          dist[i][j] = Math.min(dist[i][j], dist[i][k] + dist[k][j]);
  }
  ```
### Minimum Spanning Trees (MST): Kruskal & Prim's
- **Kruskal's Algorithm with DSU**: $\mathcal{O}(E \log E)$ Time | $\mathcal{O}(V)$ Space
  ```js
  function kruskalMST(n, edges) {
    edges.sort((a, b) => a[2] - b[2]);
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    let total = 0, count = 0;
    for (const [u, v, wt] of edges) {
      const ru = find(u), rv = find(v);
      // [KEY IDEA] Cycle prevention: union only if endpoints have different DSU roots:
      if (ru !== rv) {
        parent[ru] = rv; total += wt; count++;
        if (count === n - 1) break;
      }
    }
    return count === n - 1 ? total : -1;
  }
  ```
- **Prim's Algorithm with `MinHeap`**: $\mathcal{O}(E \log V)$ Time | $\mathcal{O}(V)$ Space
  ```js
  function primMST(n, adj) {
    const inMST = new Array(n).fill(false);
    const pq = new MinHeap();
    pq.push([0, 0]);
    let total = 0, count = 0;
    while (pq.size > 0 && count < n) {
      const [wt, u] = pq.pop();
      // [KEY IDEA] Greedy vertex expansion: mark visited and push non-MST neighbor edges:
      if (inMST[u]) continue;
      inMST[u] = true; total += wt; count++;
      for (const [v, edgeWt] of adj[u]) {
        if (!inMST[v]) pq.push([edgeWt, v]);
      }
    }
    return count === n ? total : -1;
  }
  ```

## 5. Dynamic Programming (DP) Mastery
### The 5-Step DP Formulation Engine
- **Framework Checklist**:
  - `1. State Definition`: What does `dp[i]` or `dp[i][j]` represent mathematically?
  - `2. Recurrence Relation`: Transition from subproblems to current state
  - `3. Base Cases`: Smallest solvable inputs
  - `4. Direction of Computation`: Ensure subproblems are solved before dependent states
  - `5. Space Optimization`: Can $\mathcal{O}(N)$ reduce to $\mathcal{O}(1)$ by retaining only previous states? (Top-down: `new Map()` or typed `Int32Array` memoization!)
### 1D Dynamic Programming: House Robber, Coin Change, LIS
- **House Robber (LeetCode 198)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function rob(nums) {
    let prev1 = 0, prev2 = 0;  // prev1 = dp[i-1], prev2 = dp[i-2]
    for (const num of nums) {
      // [KEY IDEA] Space optimization: only track dp[i-1] and dp[i-2]:
      [prev2, prev1] = [prev1, Math.max(prev1, prev2 + num)];
    }
    return prev1;
  }
  ```
- **Coin Change (Fewest Coins - LeetCode 322)**: $\mathcal{O}(\text{amount} \times N)$ Time | $\mathcal{O}(\text{amount})$ Space
  ```js
  function coinChange(coins, amount) {
    const dp = new Array(amount + 1).fill(amount + 1);
    dp[0] = 0;
    for (let i = 1; i <= amount; i++) {
      for (const coin of coins) {
        // [KEY IDEA] Unbounded state transition: 1 + min coins for remaining amount:
        if (i >= coin) dp[i] = Math.min(dp[i], 1 + dp[i - coin]);
      }
    }
    return dp[amount] > amount ? -1 : dp[amount];
  }
  ```
- **Longest Increasing Subsequence (LIS - LeetCode 300 via Patience Sort)**: $\mathcal{O}(N \log N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function lengthOfLIS(nums) {
    const tails = [];
    for (const x of nums) {
      // [KEY IDEA] Binary search (lower_bound) on tails for smallest tail >= x:
      let lo = 0, hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (tails[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      if (lo === tails.length) [hl]tails.push(x);[/hl]
      else [hl]tails[lo] = x;[/hl]
    }
    return tails.length;
  }
  ```
### 2D Grid DP: Unique Paths & Minimum Path Sum
- **Unique Paths (LeetCode 62)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function uniquePaths(m, n) {
    const dp = new Array(n).fill(1);
    for (let r = 1; r < m; r++)
      // [KEY IDEA] 1D row rolling array: dp[c] accumulates top + left:
      for (let c = 1; c < n; c++) dp[c] += dp[c - 1];
    return dp[n - 1];
  }
  ```
- **Minimum Path Sum (LeetCode 64)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function minPathSum(grid) {
    const m = grid.length, n = grid[0].length;
    const dp = new Array(n).fill(0);
    dp[0] = grid[0][0];
    for (let c = 1; c < n; c++) dp[c] = dp[c - 1] + grid[0][c];
    for (let r = 1; r < m; r++) {
      dp[0] += grid[r][0];
      for (let c = 1; c < n; c++) {
        // [KEY IDEA] Choose minimum between top and left incoming paths:
        dp[c] = Math.min(dp[c], dp[c - 1]) + grid[r][c];
      }
    }
    return dp[n - 1];
  }
  ```
### Knapsack Patterns: 0/1 vs Unbounded
- **0/1 Knapsack (Partition Equal Subset Sum - LeetCode 416)**: $\mathcal{O}(N \times \text{target})$ Time | $\mathcal{O}(\text{target})$ Space
  ```js
  function canPartition(nums) {
    const total = nums.reduce((a, b) => a + b, 0);
    if (total & 1) return false;
    const target = total >> 1;
    const dp = new Uint8Array(target + 1);
    dp[0] = 1;
    for (const num of nums) {
      // [KEY IDEA] 0/1 Knapsack: REVERSE iteration (target down to num) prevents reuse:
      for (let j = target; j >= num; j--) dp[j] = dp[j] || dp[j - num];
    }
    return dp[target] === 1;
  }
  ```
- **Unbounded Knapsack (Coin Change II - LeetCode 518)**: $\mathcal{O}(N \times \text{amount})$ Time | $\mathcal{O}(\text{amount})$ Space
  ```js
  function change(amount, coins) {
    const dp = new Array(amount + 1).fill(0);
    dp[0] = 1;
    for (const coin of coins) {
      // [KEY IDEA] Unbounded Knapsack: FORWARD iteration (coin up to amount) enables reuse:
      for (let j = coin; j <= amount; j++) dp[j] += dp[j - coin];
    }
    return dp[amount];
  }
  ```
### String DP: Longest Common Subsequence & Edit Distance
- **Longest Common Subsequence (LCS - LeetCode 1143)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(M \times N)$ Space
  ```js
  function longestCommonSubsequence(t1, t2) {
    const m = t1.length, n = t2.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        // [KEY IDEA] If characters match, extend diagonal; else take max of subproblems:
        if (t1[i - 1] === t2[j - 1]) dp[i][j] = 1 + dp[i - 1][j - 1];
        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[m][n];
  }
  ```
- **Edit Distance / Levenshtein (LeetCode 72)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(M \times N)$ Space
  ```js
  function minDistance(w1, w2) {
    const m = w1.length, n = w2.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        // [KEY IDEA] If match: no cost; else take 1 + min(replace, delete, insert):
        if (w1[i - 1] === w2[j - 1]) dp[i][j] = dp[i - 1][j - 1];
        else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[m][n];
  }
  ```
### Advanced DP Paradigms: State Machine & Interval DP
- **State Machine DP: Stock with Cooldown (LeetCode 309)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function maxProfitCooldown(prices) {
    if (prices.length <= 1) return 0;
    let hold = -prices[0], sold = 0, rest = 0;
    for (let i = 1; i < prices.length; i++) {
      const p = prices[i], prevSold = sold;
      // [KEY IDEA] Tri-state machine with mandatory 1-day rest after sell:
      sold = hold + p;
      hold = Math.max(hold, rest - p);
      rest = Math.max(rest, prevSold);
    }
    return Math.max(sold, rest);
  }
  ```
- **Interval DP: Burst Balloons (LeetCode 312)**: $\mathcal{O}(N^3)$ Time | $\mathcal{O}(N^2)$ Space
  ```js
  function maxCoins(nums) {
    const arr = [1, ...nums, 1], n = nums.length;
    const dp = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(0));
    for (let len = 1; len <= n; len++) {
      for (let l = 1; l <= n - len + 1; l++) {
        const r = l + len - 1;
        for (let k = l; k <= r; k++) {
          // [KEY IDEA] Interval DP: 'k' is chosen as the LAST balloon to burst in [l, r]:
          const coins = arr[l - 1] * arr[k] * arr[r + 1] + dp[l][k - 1] + dp[k + 1][r];
          dp[l][r] = Math.max(dp[l][r], coins);
        }
      }
    }
    return dp[1][n];
  }
  ```

## 6. Bit Manipulation & Number Theory Math
### Bitwise Hacks & Idioms
- **Brian Kernighan's Algorithm (Number of 1 Bits - LeetCode 191)**: $\mathcal{O}(\text{set bits})$ Time | $\mathcal{O}(1)$ Space
  ```js
  function hammingWeight(n) {
    let count = 0;
    n >>>= 0;  // Treat as unsigned 32-bit integer in JS!
    while (n !== 0) {
      // [KEY IDEA] n & (n - 1) clears the lowest set bit in O(1):
      n &= (n - 1);
      count++;
    }
    return count;
  }
  ```
- **Single Number via XOR Cancellation (LeetCode 136)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function singleNumber(nums) {
    let unique = 0;
    for (const num of nums) {
      // [KEY IDEA] XOR cancellation: x ^ x = 0 leaves only the unique element:
      unique ^= num;
    }
    return unique;
  }
  ```
- **Subset Generation via Bitmasking**: $\mathcal{O}(2^N \times N)$ Time | $\mathcal{O}(1)$ Extra Space
  ```js
  function subsetsBitmask(nums) {
    const n = nums.length, res = [];
    for (let mask = 0; mask < (1 << n); mask++) {
      const cur = [];
      // [KEY IDEA] Test if i-th bit is set to include element in current subset:
      for (let i = 0; i < n; i++) if (mask & (1 << i)) cur.push(nums[i]);
      res.push(cur);
    }
    return res;
  }
  ```
### Number Theory & Prime Mathematics
- **Euclidean GCD & Overflow-Safe LCM**: $\mathcal{O}(\log(\min(A, B)))$ Time | $\mathcal{O}(1)$ Space
  ```js
  function gcd(a, b) {
    while (b !== 0) [a, b] = [b, a % b];
    return a;
  }
  function lcm(a, b) {
    if (a === 0 || b === 0) return 0;
    // [KEY IDEA] Divide first by GCD before multiplying:
    return (a / gcd(a, b)) * b;
  }
  ```
- **Sieve of Eratosthenes (Count Primes - LeetCode 204)**: $\mathcal{O}(N \log(\log N))$ Time | $\mathcal{O}(N)$ Space
  ```js
  function countPrimes(n) {
    if (n <= 2) return 0;
    const prime = new Uint8Array(n).fill(1);
    prime[0] = prime[1] = 0;
    for (let i = 2; i * i < n; i++) {
      if (prime[i]) {
        // [KEY IDEA] Start marking multiples from i * i up to n:
        for (let j = [hl]i * i[/hl]; j < n; j += i) prime[j] = 0;
      }
    }
    let count = 0;
    for (let i = 2; i < n; i++) count += prime[i];
    return count;
  }
  ```
- **Binary Fast Exponentiation (LeetCode 50 - `pow(x, n)`)**: $\mathcal{O}(\log N)$ Time | $\mathcal{O}(1)$ Space
  ```js
  function myPow(x, n) {
    // [KEY IDEA] Use division by 2 (Math.floor), NOT >> 1, to avoid 32-bit overflow on n = 2^31 - 1:
    if (n < 0) { x = 1 / x; n = -n; }
    let ans = 1;
    while (n > 0) {
      if (n % 2 === 1) ans *= x;
      x *= x;
      n = Math.floor(n / 2);
    }
    return ans;
  }
  ```

## 7. Advanced String Matching & Parsing Patterns
### Knuth-Morris-Pratt (KMP) Algorithm (LeetCode 28)
- **Longest Proper Prefix which is also Suffix (LPS)**: $\mathcal{O}(M)$ Precomputation
- **Linear String Search**: $\mathcal{O}(N + M)$ Time | $\mathcal{O}(M)$ Space
  ```js
  function buildLPS(pat) {
    const lps = new Array(pat.length).fill(0);
    let len = 0, i = 1;
    while (i < pat.length) {
      if (pat[i] === pat[len]) lps[i++] = ++len;
      else if (len !== 0) len = lps[len - 1];
      else lps[i++] = 0;
    }
    return lps;
  }
  function strStrKMP(haystack, needle) {
    if (!needle) return 0;
    const lps = buildLPS(needle);
    let i = 0, j = 0;
    while (i < haystack.length) {
      if (haystack[i] === needle[j]) { i++; j++; }
      if (j === needle.length) return i - j;
      else if (i < haystack.length && haystack[i] !== needle[j]) {
        // [KEY IDEA] On mismatch, backtrack pattern index via LPS without moving text pointer:
        if (j !== 0) j = [hl]lps[j - 1][/hl];
        else i++;
      }
    }
    return -1;
  }
  ```
### Rabin-Karp Rolling Hash (Modulo-Safe)
- **Polynomial Rolling Hash Function**: Average $\mathcal{O}(N + M)$ Time | $\mathcal{O}(1)$ Extra Space
  ```js
  function rabinKarp(text, pat) {
    const n = text.length, m = pat.length;
    if (m > n) return -1;
    const BASE = 256, MOD = 1_000_000_007;
    let patHash = 0, winHash = 0, power = 1;
    for (let i = 0; i < m - 1; i++) power = (power * BASE) % MOD;
    for (let i = 0; i < m; i++) {
      patHash = (patHash * BASE + pat.charCodeAt(i)) % MOD;
      winHash = (winHash * BASE + text.charCodeAt(i)) % MOD;
    }
    for (let i = 0; i <= n - m; i++) {
      if (patHash === winHash && text.slice(i, i + m) === pat) return i;
      if (i < n - m) {
        // [KEY IDEA] Add MOD before % so JS remainder never turns negative:
        winHash = (winHash - (text.charCodeAt(i) * power) % MOD + MOD) % MOD;
        winHash = (winHash * BASE + text.charCodeAt(i + m)) % MOD;
      }
    }
    return -1;
  }
  ```
### Z-Algorithm (Linear Exact String Matching)
- **Z-Array Construction**: $Z[i]$ stores length of longest substring from $s[i]$ matching prefix of $s$: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function buildZArray(s) {
    const n = s.length, z = new Array(n).fill(0);
    let l = 0, r = 0;
    for (let i = 1; i < n; i++) {
      // [KEY IDEA] Reuse precomputed Z-values inside the current [L, R] Z-box:
      if (i <= r) z[i] = Math.min(r - i + 1, z[i - l]);
      while (i + z[i] < n && s[z[i]] === s[i + z[i]]) z[i]++;
      if (i + z[i] - 1 > r) { l = i; r = i + z[i] - 1; }
    }
    return z;
  }
  ```
### Manacher's Linear Palindromic Algorithm (LeetCode 5)
- **Centering & Symmetry Radius Optimization**: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```js
  function longestPalindromeManacher(s) {
    if (s.length < 2) return s;
    const t = '^#' + s.split('').join('#') + '#$';
    const p = new Array(t.length).fill(0);
    let center = 0, right = 0, maxLen = 0, centerIdx = 0;
    for (let i = 1; i < t.length - 1; i++) {
      const mirror = 2 * center - i;
      // [KEY IDEA] Mirror symmetry optimization: borrow radius from mirror across center:
      if (right > i) p[i] = Math.min(right - i, p[mirror]);
      while (t[i + 1 + p[i]] === t[i - 1 - p[i]]) p[i]++;
      if (i + p[i] > right) { center = i; right = i + p[i]; }
      if (p[i] > maxLen) { maxLen = p[i]; centerIdx = i; }
    }
    const start = Math.floor((centerIdx - 1 - maxLen) / 2);
    return s.slice(start, start + maxLen);
  }
  ```

---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 440
---

# ⚡ Algorithm Design & Problem-Solving Patterns in C++

## 1. Two Pointers, Sliding Window & Prefix Sums
### Opposite-Direction Two Pointers (Inward Convergence)
- **Convergence Principle**: Pointers initialize at boundaries (`0` and `N - 1`), converging inward based on monotonic conditions
- **Two Sum II - Input Array Is Sorted (LeetCode 167)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  vector<int> twoSumSorted(const vector<int>& numbers, int target) {
    int left = 0, right = (int)numbers.size() - 1;
    while (left < right) {
      int s = numbers[left] + numbers[right];
      // [KEY IDEA] Inward convergence based on target comparison:
      if (s == target) return {left + 1, right + 1};  // 1-based index
      else if (s < target) [hl]left++;[/hl]  // Need larger sum
      else [hl]right--;[/hl]                // Need smaller sum
    }
    return {-1, -1};
  }
  ```
- **Container With Most Water (LeetCode 11)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int maxArea(const vector<int>& height) {
    int left = 0, right = (int)height.size() - 1, maxWater = 0;
    while (left < right) {
      int h = min(height[left], height[right]);
      maxWater = max(maxWater, h * (right - left));
      // [KEY IDEA] Greedy bottleneck elimination: always advance the shorter pillar:
      if (height[left] < height[right]) [hl]left++;[/hl]
      else [hl]right--;[/hl]
    }
    return maxWater;
  }
  ```
- **3-Sum Problem (LeetCode 15)**: $\mathcal{O}(N^2)$ Time | $\mathcal{O}(1)$ Extra Space
  ```cpp
  vector<vector<int>> threeSum(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> result;
    int n = (int)nums.size();
    for (int i = 0; i < n - 2; i++) {
      if (nums[i] > 0) break;  // Cannot sum to 0 if smallest > 0
      // [KEY IDEA] Skip duplicate anchor to prevent identical triplets:
      if (i > 0 && nums[i] == nums[i - 1]) continue;
      int left = i + 1, right = n - 1;
      while (left < right) {
        int s = nums[i] + nums[left] + nums[right];
        if (s == 0) {
          result.push_back({nums[i], nums[left], nums[right]});
          // [KEY IDEA] Skip duplicate inner pairs:
          while (left < right && nums[left] == nums[left + 1]) left++;
          while (left < right && nums[right] == nums[right - 1]) right--;
          left++; right--;
        } else if (s < 0) left++;
        else right--;
      }
    }
    return result;
  }
  ```
- **Valid Palindrome with Alphanumeric Filtering (LeetCode 125)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  bool isPalindrome(const string& s) {
    int left = 0, right = (int)s.size() - 1;
    while (left < right) {
      // [KEY IDEA] Cast to unsigned char before isalnum/tolower (avoids UB on negative char):
      while (left < right && !isalnum((unsigned char)s[left])) left++;
      while (left < right && !isalnum((unsigned char)s[right])) right--;
      if (tolower((unsigned char)s[left]) != tolower((unsigned char)s[right])) return false;
      left++; right--;
    }
    return true;
  }
  ```
### Same-Direction Fast & Slow Pointers (Runner Pattern)
- **In-Place Array Deduplication (LeetCode 26)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int removeDuplicates(vector<int>& nums) {
    if (nums.empty()) return 0;
    int slow = 0;
    for (int fast = 1; fast < (int)nums.size(); fast++) {
      // [KEY IDEA] Fast runner writes to slow pointer only on distinct element discovery:
      if (nums[fast] != nums[slow]) {
        slow++;
        nums[slow] = nums[fast];
      }
    }
    return slow + 1;
  }
  ```
### Fixed & Dynamic Sliding Window
- **Fixed-Size Sliding Window**: Max sum subarray of size $K$: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  long long maxSubarraySumFixed(const vector<int>& nums, int k) {
    long long windowSum = 0, maxSum = LLONG_MIN;
    for (int i = 0; i < (int)nums.size(); i++) {
      windowSum += nums[i];
      if (i >= k - 1) {
        maxSum = max(maxSum, windowSum);
        // [KEY IDEA] Discard leftmost element as window slides:
        windowSum -= [hl]nums[i - k + 1][/hl];
      }
    }
    return maxSum;
  }
  ```
- **Dynamic Variable Window (LeetCode 3 - Longest Substring Without Repeating)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(\min(N, M))$ Space
  ```cpp
  int lengthOfLongestSubstring(const string& s) {
    unordered_map<char, int> lastIndex;
    int maxLen = 0, left = 0;
    for (int right = 0; right < (int)s.size(); right++) {
      char c = s[right];
      // [KEY IDEA] Jump left pointer past previous occurrence of duplicate:
      if (lastIndex.count(c) && lastIndex[c] >= left) {
        left = [hl]lastIndex[c] + 1[/hl];
      }
      lastIndex[c] = right;
      maxLen = max(maxLen, right - left + 1);
    }
    return maxLen;
  }
  ```
- **Minimum Size Subarray Sum (LeetCode 209)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int minSubArrayLen(int target, const vector<int>& nums) {
    int left = 0, s = 0, minLen = INT_MAX;
    for (int right = 0; right < (int)nums.size(); right++) {
      s += nums[right];
      // [KEY IDEA] Shrink window from left while target sum is satisfied:
      while (s >= target) {
        minLen = min(minLen, right - left + 1);
        s -= [hl]nums[left][/hl];
        left++;
      }
    }
    return minLen == INT_MAX ? 0 : minLen;
  }
  ```
### Prefix Sums & Difference Arrays
- **Subarray Sum Equals K (LeetCode 560)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  int subarraySum(const vector<int>& nums, int k) {
    unordered_map<int, int> freq;
    freq[0] = 1;
    int count = 0, prefixSum = 0;
    for (int num : nums) {
      prefixSum += num;
      // [KEY IDEA] If (prefixSum - k) seen before, a valid subarray exists:
      if (auto it = freq.find([hl]prefixSum - k[/hl]); it != freq.end()) {
        count += it->second;
      }
      freq[prefixSum]++;
    }
    return count;
  }
  ```
- **2D Matrix Range Sum Query (LeetCode 304 - Inclusion-Exclusion)**: $\mathcal{O}(1)$ Query | $\mathcal{O}(M \times N)$ Space
  ```cpp
  class NumMatrix {
    vector<vector<int>> p;
  public:
    NumMatrix(const vector<vector<int>>& matrix) {
      int m = (int)matrix.size(), n = m ? (int)matrix[0].size() : 0;
      p.assign(m + 1, vector<int>(n + 1, 0));
      for (int r = 0; r < m; r++)
        for (int c = 0; c < n; c++)
          p[r + 1][c + 1] = matrix[r][c] + p[r][c + 1] + p[r + 1][c] - p[r][c];
    }
    // [KEY IDEA] 2D Inclusion-Exclusion formula for O(1) rectangular query:
    int sumRegion(int r1, int c1, int r2, int c2) const {
      return p[r2 + 1][c2 + 1] - p[r1][c2 + 1] - p[r2 + 1][c1] + p[r1][c1];
    }
  };
  ```
- **Difference Array (Range Updates in $\mathcal{O}(1)$)**: $\mathcal{O}(N + Q)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  class DifferenceArray {
    vector<int> diff;
  public:
    DifferenceArray(const vector<int>& nums) : diff(nums.size()) {
      diff[0] = nums[0];
      for (size_t i = 1; i < nums.size(); i++) diff[i] = nums[i] - nums[i - 1];
    }
    // [KEY IDEA] O(1) boundary updates: add at L, subtract at R + 1:
    void update(int i, int j, int val) {
      diff[i] += val;
      if (j + 1 < (int)diff.size()) diff[j + 1] -= val;
    }
    vector<int> result() const {
      vector<int> res(diff.size());
      res[0] = diff[0];
      for (size_t i = 1; i < diff.size(); i++) res[i] = res[i - 1] + diff[i];
      return res;
    }
  };
  ```

## 2. Searching, Sorting & Divide-and-Conquer
### Binary Search on Monotonic Predicates (Search on Answer)
- **Universal Predicate Framework**: Map candidate space to $[\text{low}, \text{high}]$ and binary search for boundary
- **Capacity To Ship Packages Within D Days (LeetCode 1011)**: $\mathcal{O}(N \log(\sum W))$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int shipWithinDays(const vector<int>& weights, int days) {
    auto canShip = [&](int cap) {
      int needed = 1, load = 0;
      for (int w : weights) {
        if (load + w > cap) { needed++; load = 0; }
        load += w;
      }
      return needed <= days;
    };
    int low = *max_element(weights.begin(), weights.end());
    int high = accumulate(weights.begin(), weights.end(), 0);
    int ans = high;
    while (low <= high) {
      int mid = low + ((high - low) >> 1);
      // [KEY IDEA] Feasible mid found: record answer and try smaller capacity:
      if (canShip(mid)) { [hl]ans = mid; high = mid - 1;[/hl] }
      else { [hl]low = mid + 1;[/hl] }
    }
    return ans;
  }
  ```
- **Koko Eating Bananas (LeetCode 875)**: $\mathcal{O}(N \log(\max P))$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int minEatingSpeed(const vector<int>& piles, int h) {
    int low = 1, high = *max_element(piles.begin(), piles.end()), speed = high;
    while (low <= high) {
      int mid = low + ((high - low) >> 1);
      // [KEY IDEA] Ceil division for eating speed hours (use long long to prevent overflow):
      long long totalHours = 0;
      for (int p : piles) totalHours += (p + mid - 1LL) / mid;
      if (totalHours <= h) { speed = mid; high = mid - 1; }
      else low = mid + 1;
    }
    return speed;
  }
  ```
### Divide and Conquer: MergeSort & 3-Way QuickSort
- **Merge Sort (Stable Sorting)**: $\mathcal{O}(N \log N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  void mergeSort(vector<int>& arr, int l, int r) {
    if (l >= r) return;
    int mid = l + ((r - l) >> 1);
    mergeSort(arr, l, mid);
    mergeSort(arr, mid + 1, r);
    // [KEY IDEA] Merge two sorted halves; <= retains original order (stable):
    vector<int> temp;
    temp.reserve(r - l + 1);
    int i = l, j = mid + 1;
    while (i <= mid && j <= r) {
      if (arr[i] <= arr[j]) temp.push_back(arr[i++]);
      else temp.push_back(arr[j++]);
    }
    while (i <= mid) temp.push_back(arr[i++]);
    while (j <= r) temp.push_back(arr[j++]);
    copy(temp.begin(), temp.end(), arr.begin() + l);
  }
  ```
- **QuickSort with 3-Way Dutch National Flag Partitioning**: $\mathcal{O}(N \log N)$ Avg Time | $\mathcal{O}(\log N)$ Stack Space
  ```cpp
  void quickSort3Way(vector<int>& arr, int l, int r) {
    if (l >= r) return;
    int lt = l, gt = r, i = l + 1, pivot = arr[l];
    // [KEY IDEA] 3-Way Dutch National Flag: partition into < pivot, == pivot, > pivot:
    while (i <= gt) {
      if (arr[i] < pivot) swap(arr[lt++], arr[i++]);
      else if (arr[i] > pivot) swap(arr[i], arr[gt--]);
      else i++;
    }
    quickSort3Way(arr, l, lt - 1);
    quickSort3Way(arr, gt + 1, r);
  }
  ```
- **Quickselect (K-th Largest Element - LeetCode 215)**: Average $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int findKthLargest(vector<int>& nums, int k) {
    int target = (int)nums.size() - k, left = 0, right = (int)nums.size() - 1;
    while (left <= right) {
      int pivot = nums[right], pIdx = left;
      for (int i = left; i < right; i++) {
        if (nums[i] <= pivot) swap(nums[i], nums[pIdx++]);
      }
      swap(nums[pIdx], nums[right]);
      // [KEY IDEA] Quickselect: only recurse into partition containing target rank (STL: std::nth_element):
      if (pIdx == target) return nums[pIdx];
      else if (pIdx < target) left = pIdx + 1;
      else right = pIdx - 1;
    }
    return -1;
  }
  ```
### Non-Comparison Sorting: Counting & Radix Sort
- **Counting Sort**: $\mathcal{O}(N + K)$ Time | $\mathcal{O}(K)$ Space ($K$ = value range)
  ```cpp
  void countingSort(vector<int>& arr, int minV, int maxV) {
    vector<int> count(maxV - minV + 1, 0);
    // [KEY IDEA] Shift values by minV offset to handle non-zero based integers:
    for (int x : arr) count[x - minV]++;
    int idx = 0;
    for (int i = 0; i < (int)count.size(); i++) {
      for (int c = 0; c < count[i]; c++) arr[idx++] = i + minV;
    }
  }
  ```
- **Radix Sort (LSD for Non-Negative Integers)**: $\mathcal{O}(D \times (N + B))$ Time | $\mathcal{O}(N + B)$ Space
  ```cpp
  void radixSort(vector<int>& arr) {
    if (arr.empty()) return;
    int mx = *max_element(arr.begin(), arr.end());
    for (long long exp = 1; mx / exp > 0; exp *= 10) {
      vector<int> output(arr.size()), count(10, 0);
      for (int x : arr) count[(x / exp) % 10]++;
      for (int i = 1; i < 10; i++) count[i] += count[i - 1];
      for (int i = (int)arr.size() - 1; i >= 0; i--) {
        // [KEY IDEA] Stable LSD sorting by digit bucket: (arr[i] / exp) % 10:
        int d = (arr[i] / exp) % 10;
        output[--count[d]] = arr[i];
      }
      arr.swap(output);
    }
  }
  ```

## 3. Recursion & Backtracking Mastery
### The Universal Backtracking Framework
- **State Machine Lifecycle**:
  - `1. Base Case`: Target state reached $\rightarrow$ copy/record solution (`res.push_back(path)`)
  - `2. Explore Choices`: Loop through candidates
  - `3. Choose & Prune`: Apply candidate + validate constraints
  - `4. Recurse`: Move to next depth level
  - `5. Unchoose (Backtrack)`: `pop_back()` / revert state to restore caller context
### Subsets & Combinations (LeetCode 78, 90, 39)
- **Subsets with Duplicates (LeetCode 90)**: $\mathcal{O}(2^N)$ Time | $\mathcal{O}(N)$ Stack Space
  ```cpp
  vector<vector<int>> subsetsWithDup(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> res;
    vector<int> path;
    auto bt = [&](auto&& self, int start) -> void {
      res.push_back(path);
      for (int i = start; i < (int)nums.size(); i++) {
        // [KEY IDEA] Skip duplicate choices at the same recursion depth:
        if (i > start && nums[i] == nums[i - 1]) continue;
        path.push_back(nums[i]);   // 1. Choose
        self(self, i + 1);         // 2. Recurse
        path.pop_back();           // 3. Unchoose (Backtrack)
      }
    };
    bt(bt, 0);
    return res;
  }
  ```
- **Combination Sum (Unlimited Reuse - LeetCode 39)**: $\mathcal{O}(2^{\text{target}})$ Time | $\mathcal{O}(\frac{\text{target}}{\min})$ Space
  ```cpp
  vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
    sort(candidates.begin(), candidates.end());
    vector<vector<int>> res;
    vector<int> path;
    auto bt = [&](auto&& self, int start, int remain) -> void {
      if (remain == 0) { res.push_back(path); return; }
      for (int i = start; i < (int)candidates.size(); i++) {
        if (candidates[i] > remain) break;
        path.push_back(candidates[i]);
        // [KEY IDEA] Pass 'i' instead of 'i + 1' to allow unlimited reuse of candidate:
        self(self, i, remain - candidates[i]);
        path.pop_back();
      }
    };
    bt(bt, 0, target);
    return res;
  }
  ```
### Permutations (LeetCode 46)
- **Permutations with Boolean Used Array**: $\mathcal{O}(N! \times N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  vector<vector<int>> permute(const vector<int>& nums) {
    vector<vector<int>> res;
    vector<int> path;
    vector<uint8_t> used(nums.size(), 0);  // Avoids vector<bool> bit-proxy overhead
    auto bt = [&](auto&& self) -> void {
      if (path.size() == nums.size()) { res.push_back(path); return; }
      for (size_t i = 0; i < nums.size(); i++) {
        if (used[i]) continue;
        // [KEY IDEA] Boolean array tracks visited elements in current path:
        used[i] = 1; path.push_back(nums[i]);
        self(self);
        used[i] = 0; path.pop_back();
      }
    };
    bt(bt);
    return res;
  }
  ```
### 2D Grid & Constraint Backtracking: Word Search, N-Queens, Sudoku
- **Word Search in 2D Board (LeetCode 79)**: $\mathcal{O}(M \times N \times 3^L)$ Time | $\mathcal{O}(L)$ Space
  ```cpp
  bool exist(vector<vector<char>>& board, const string& word) {
    int m = (int)board.size(), n = (int)board[0].size();
    auto dfs = [&](auto&& self, int r, int c, int idx) -> bool {
      if (idx == (int)word.size()) return true;
      if (r < 0 || r >= m || c < 0 || c >= n || board[r][c] != word[idx]) return false;
      char temp = board[r][c];
      // [KEY IDEA] In-place grid marking and state restoration (Backtrack):
      board[r][c] = '#';
      bool found = self(self, r+1, c, idx+1) || self(self, r-1, c, idx+1)
                || self(self, r, c+1, idx+1) || self(self, r, c-1, idx+1);
      board[r][c] = temp;
      return found;
    };
    for (int r = 0; r < m; r++)
      for (int c = 0; c < n; c++)
        if (dfs(dfs, r, c, 0)) return true;
    return false;
  }
  ```
- **N-Queens Solver (LeetCode 51)**: $\mathcal{O}(N!)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  vector<vector<string>> solveNQueens(int n) {
    vector<uint8_t> cols(n, 0), d1(2 * n, 0), d2(2 * n, 0);
    vector<string> board(n, string(n, '.'));
    vector<vector<string>> res;
    auto bt = [&](auto&& self, int r) -> void {
      if (r == n) { res.push_back(board); return; }
      for (int c = 0; c < n; c++) {
        // [KEY IDEA] O(1) 3-way conflict check: column, diagonal (r-c+n), anti-diagonal (r+c):
        if (cols[c] || [hl]d1[r - c + n] || d2[r + c][/hl]) continue;
        board[r][c] = 'Q'; cols[c] = d1[r - c + n] = d2[r + c] = 1;
        self(self, r + 1);
        board[r][c] = '.'; cols[c] = d1[r - c + n] = d2[r + c] = 0;
      }
    };
    bt(bt, 0);
    return res;
  }
  ```
- **Sudoku Solver (LeetCode 37)**: $\mathcal{O}(9^M)$ Time ($M$ = empty cells) | $\mathcal{O}(1)$ Extra Space
  ```cpp
  bool isValidSudokuCell(const vector<vector<char>>& b, int r, int c, char val) {
    for (int i = 0; i < 9; i++) {
      if (b[r][i] == val || b[i][c] == val) return false;
      // [KEY IDEA] Validate 3x3 sub-box index mapping: 3*(r/3) + i/3, 3*(c/3) + i%3:
      if (b[3 * (r / 3) + i / 3][3 * (c / 3) + i % 3] == val) return false;
    }
    return true;
  }
  bool solveSudoku(vector<vector<char>>& board) {
    for (int r = 0; r < 9; r++) {
      for (int c = 0; c < 9; c++) {
        if (board[r][c] == '.') {
          for (char ch = '1'; ch <= '9'; ch++) {
            if (isValidSudokuCell(board, r, c, ch)) {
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
  ```cpp
  int numIslands(vector<vector<char>>& grid) {
    if (grid.empty()) return 0;
    int m = (int)grid.size(), n = (int)grid[0].size(), islands = 0;
    auto sink = [&](auto&& self, int r, int c) -> void {
      if (r < 0 || r >= m || c < 0 || c >= n || grid[r][c] != '1') return;
      grid[r][c] = '0';  // Sink island in-place
      self(self, r + 1, c); self(self, r - 1, c);
      self(self, r, c + 1); self(self, r, c - 1);
    };
    for (int r = 0; r < m; r++)
      for (int c = 0; c < n; c++)
        if (grid[r][c] == '1') { islands++; sink(sink, r, c); }
    return islands;
  }
  ```
- **0-1 BFS via `std::deque`**: Shortest path on binary weights: $\mathcal{O}(V + E)$ Time | $\mathcal{O}(V)$ Space
  ```cpp
  int zeroOneBFS(int n, const vector<vector<pair<int,int>>>& adj, int src, int dest) {
    const int INF = 1e9;
    vector<int> dist(n, INF);
    dist[src] = 0;
    deque<int> dq{src};
    while (!dq.empty()) {
      int u = dq.front(); dq.pop_front();
      if (u == dest) return dist[dest];
      for (auto [v, wt] : adj[u]) {
        if (dist[u] + wt < dist[v]) {
          dist[v] = dist[u] + wt;
          // [KEY IDEA] 0-weight edges pushed to FRONT, 1-weight edges pushed to BACK:
          if (wt == 0) [hl]dq.push_front(v);[/hl]
          else [hl]dq.push_back(v);[/hl]
        }
      }
    }
    return -1;
  }
  ```
### Topological Sorting & Dependency Graphs
- **Kahn's BFS In-Degree Algorithm (LeetCode 207 - Course Schedule)**: $\mathcal{O}(V + E)$ Time | $\mathcal{O}(V)$ Space
  ```cpp
  bool canFinish(int numCourses, const vector<vector<int>>& prerequisites) {
    vector<int> inDegree(numCourses, 0);
    vector<vector<int>> adj(numCourses);
    for (const auto& p : prerequisites) {
      adj[p[1]].push_back(p[0]);
      inDegree[p[0]]++;
    }
    queue<int> q;
    for (int i = 0; i < numCourses; i++) if (inDegree[i] == 0) q.push(i);
    int resolved = 0;
    while (!q.empty()) {
      int u = q.front(); q.pop();
      resolved++;
      for (int v : adj[u]) {
        // [KEY IDEA] Push to queue only when in-degree reaches ZERO:
        if (--inDegree[v] == 0) q.push(v);
      }
    }
    return resolved == numCourses;
  }
  ```
### Shortest Path Algorithms: Dijkstra, Bellman-Ford, Floyd-Warshall
- **Dijkstra's Single-Source Shortest Path (LeetCode 743)**: $\mathcal{O}((V + E) \log V)$ Time | $\mathcal{O}(V + E)$ Space
  ```cpp
  int networkDelayTime(const vector<vector<int>>& times, int n, int k) {
    vector<vector<pair<int,int>>> adj(n + 1);
    for (const auto& t : times) adj[t[0]].push_back({t[1], t[2]});
    const int INF = 1e9;
    vector<int> dist(n + 1, INF);
    dist[k] = 0;
    using P = pair<int, int>;
    priority_queue<P, vector<P>, greater<P>> pq;
    pq.push({0, k});
    while (!pq.empty()) {
      auto [d, u] = pq.top(); pq.pop();
      if (d > dist[u]) continue;
      for (auto [v, wt] : adj[u]) {
        // [KEY IDEA] Edge relaxation: update dist and push shorter candidate to Min-Heap:
        if (d + wt < dist[v]) {
          dist[v] = [hl]d + wt[/hl];
          pq.push({[hl]dist[v][/hl], v});
        }
      }
    }
    int ans = *max_element(dist.begin() + 1, dist.end());
    return ans == INF ? -1 : ans;
  }
  ```
- **Bellman-Ford (Negative Weights & Cycle Detection)**: $\mathcal{O}(V \cdot E)$ Time | $\mathcal{O}(V)$ Space
  ```cpp
  vector<long long> bellmanFord(int n, const vector<tuple<int,int,int>>& edges, int src) {
    const long long INF = 1e18;
    vector<long long> dist(n, INF);
    dist[src] = 0;
    for (int i = 0; i < n - 1; i++) {
      for (auto [u, v, wt] : edges) {
        if (dist[u] != INF && dist[u] + wt < dist[v]) dist[v] = dist[u] + wt;
      }
    }
    // [KEY IDEA] V-th relaxation cycle check: if any dist decreases, negative cycle exists:
    for (auto [u, v, wt] : edges) {
      if (dist[u] != INF && dist[u] + wt < dist[v])
        throw runtime_error("Negative cycle detected");
    }
    return dist;
  }
  ```
- **Floyd-Warshall All-Pairs Shortest Path**: $\mathcal{O}(V^3)$ Time | $\mathcal{O}(V^2)$ Space
  ```cpp
  void floydWarshall(vector<vector<long long>>& dist, int n) {
    // [KEY IDEA] Intermediate vertex 'k' loop must be outermost:
    for (int k = 0; k < n; k++)
      for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
          dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]);
  }
  ```
### Minimum Spanning Trees (MST): Kruskal & Prim's
- **Kruskal's Algorithm with DSU**: $\mathcal{O}(E \log E)$ Time | $\mathcal{O}(V)$ Space
  ```cpp
  int kruskalMST(int n, vector<array<int, 3>>& edges) {
    sort(edges.begin(), edges.end(), [](const auto& a, const auto& b) { return a[2] < b[2]; });
    vector<int> parent(n);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](auto&& self, int i) -> int {
      return parent[i] == i ? i : parent[i] = self(self, parent[i]);
    };
    int total = 0, count = 0;
    for (const auto& [u, v, wt] : edges) {
      int ru = find(find, u), rv = find(find, v);
      // [KEY IDEA] Cycle prevention: union only if endpoints have different DSU roots:
      if (ru != rv) {
        parent[ru] = rv; total += wt; count++;
        if (count == n - 1) break;
      }
    }
    return count == n - 1 ? total : -1;
  }
  ```
- **Prim's Algorithm with `std::priority_queue`**: $\mathcal{O}(E \log V)$ Time | $\mathcal{O}(V)$ Space
  ```cpp
  int primMST(int n, const vector<vector<pair<int,int>>>& adj) {
    vector<uint8_t> inMST(n, 0);
    using P = pair<int, int>;
    priority_queue<P, vector<P>, greater<P>> pq;
    pq.push({0, 0});
    int total = 0, count = 0;
    while (!pq.empty() && count < n) {
      auto [wt, u] = pq.top(); pq.pop();
      // [KEY IDEA] Greedy vertex expansion: mark visited and push non-MST neighbor edges:
      if (inMST[u]) continue;
      inMST[u] = 1; total += wt; count++;
      for (auto [v, edgeWt] : adj[u]) {
        if (!inMST[v]) pq.push({edgeWt, v});
      }
    }
    return count == n ? total : -1;
  }
  ```

## 5. Dynamic Programming (DP) Mastery
### The 5-Step DP Formulation Engine
- **Framework Checklist**:
  - `1. State Definition`: What does `dp[i]` or `dp[i][j]` represent mathematically?
  - `2. Recurrence Relation`: Transition from subproblems to current state
  - `3. Base Cases`: Smallest solvable inputs
  - `4. Direction of Computation`: Ensure subproblems are solved before dependent states
  - `5. Space Optimization`: Can $\mathcal{O}(N)$ reduce to $\mathcal{O}(1)$ by retaining only previous states? (Top-down: `vector<int> memo(n, -1)` beats hash maps for speed!)
### 1D Dynamic Programming: House Robber, Coin Change, LIS
- **House Robber (LeetCode 198)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int rob(const vector<int>& nums) {
    int prev1 = 0, prev2 = 0;  // prev1 = dp[i-1], prev2 = dp[i-2]
    for (int num : nums) {
      // [KEY IDEA] Space optimization: only track dp[i-1] and dp[i-2]:
      int next = max(prev1, prev2 + num);
      prev2 = prev1; prev1 = next;
    }
    return prev1;
  }
  ```
- **Coin Change (Fewest Coins - LeetCode 322)**: $\mathcal{O}(\text{amount} \times N)$ Time | $\mathcal{O}(\text{amount})$ Space
  ```cpp
  int coinChange(const vector<int>& coins, int amount) {
    vector<int> dp(amount + 1, amount + 1);
    dp[0] = 0;
    for (int i = 1; i <= amount; i++) {
      for (int coin : coins) {
        // [KEY IDEA] Unbounded state transition: 1 + min coins for remaining amount:
        if (i >= coin) dp[i] = min(dp[i], 1 + dp[i - coin]);
      }
    }
    return dp[amount] > amount ? -1 : dp[amount];
  }
  ```
- **Longest Increasing Subsequence (LIS - LeetCode 300 via Patience Sort)**: $\mathcal{O}(N \log N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  int lengthOfLIS(const vector<int>& nums) {
    vector<int> tails;
    for (int x : nums) {
      // [KEY IDEA] Binary search on tails for smallest tail >= x (std::lower_bound):
      auto it = [hl]lower_bound(tails.begin(), tails.end(), x)[/hl];
      if (it == tails.end()) tails.push_back(x);
      else *it = x;
    }
    return (int)tails.size();
  }
  ```
### 2D Grid DP: Unique Paths & Minimum Path Sum
- **Unique Paths (LeetCode 62)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  int uniquePaths(int m, int n) {
    vector<int> dp(n, 1);
    for (int r = 1; r < m; r++)
      // [KEY IDEA] 1D row rolling array: dp[c] accumulates top + left:
      for (int c = 1; c < n; c++) dp[c] += dp[c - 1];
    return dp[n - 1];
  }
  ```
- **Minimum Path Sum (LeetCode 64)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  int minPathSum(const vector<vector<int>>& grid) {
    int m = (int)grid.size(), n = (int)grid[0].size();
    vector<int> dp(n, 0);
    dp[0] = grid[0][0];
    for (int c = 1; c < n; c++) dp[c] = dp[c - 1] + grid[0][c];
    for (int r = 1; r < m; r++) {
      dp[0] += grid[r][0];
      for (int c = 1; c < n; c++) {
        // [KEY IDEA] Choose minimum between top and left incoming paths:
        dp[c] = min(dp[c], dp[c - 1]) + grid[r][c];
      }
    }
    return dp[n - 1];
  }
  ```
### Knapsack Patterns: 0/1 vs Unbounded
- **0/1 Knapsack (Partition Equal Subset Sum - LeetCode 416)**: $\mathcal{O}(N \times \text{target})$ Time | $\mathcal{O}(\text{target})$ Space
  ```cpp
  bool canPartition(const vector<int>& nums) {
    int total = accumulate(nums.begin(), nums.end(), 0);
    if (total & 1) return false;
    int target = total / 2;
    vector<uint8_t> dp(target + 1, 0);
    dp[0] = 1;
    for (int num : nums) {
      // [KEY IDEA] 0/1 Knapsack: REVERSE iteration (target down to num) prevents reuse:
      for (int j = target; j >= num; j--) dp[j] = dp[j] || dp[j - num];
    }
    return dp[target] != 0;
  }
  ```
- **Unbounded Knapsack (Coin Change II - LeetCode 518)**: $\mathcal{O}(N \times \text{amount})$ Time | $\mathcal{O}(\text{amount})$ Space
  ```cpp
  int change(int amount, const vector<int>& coins) {
    vector<unsigned long long> dp(amount + 1, 0);
    dp[0] = 1;
    for (int coin : coins) {
      // [KEY IDEA] Unbounded Knapsack: FORWARD iteration (coin up to amount) enables reuse:
      for (int j = coin; j <= amount; j++) dp[j] += dp[j - coin];
    }
    return (int)dp[amount];
  }
  ```
### String DP: Longest Common Subsequence & Edit Distance
- **Longest Common Subsequence (LCS - LeetCode 1143)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(M \times N)$ Space
  ```cpp
  int longestCommonSubsequence(const string& t1, const string& t2) {
    int m = (int)t1.size(), n = (int)t2.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; i++) {
      for (int j = 1; j <= n; j++) {
        // [KEY IDEA] If characters match, extend diagonal; else take max of subproblems:
        if (t1[i - 1] == t2[j - 1]) dp[i][j] = 1 + dp[i - 1][j - 1];
        else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[m][n];
  }
  ```
- **Edit Distance / Levenshtein (LeetCode 72)**: $\mathcal{O}(M \times N)$ Time | $\mathcal{O}(M \times N)$ Space
  ```cpp
  int minDistance(const string& w1, const string& w2) {
    int m = (int)w1.size(), n = (int)w2.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 0; i <= m; i++) dp[i][0] = i;
    for (int j = 0; j <= n; j++) dp[0][j] = j;
    for (int i = 1; i <= m; i++) {
      for (int j = 1; j <= n; j++) {
        // [KEY IDEA] If match: no cost; else take 1 + min(replace, delete, insert):
        if (w1[i - 1] == w2[j - 1]) dp[i][j] = dp[i - 1][j - 1];
        else dp[i][j] = 1 + min({dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]});
      }
    }
    return dp[m][n];
  }
  ```
### Advanced DP Paradigms: State Machine & Interval DP
- **State Machine DP: Stock with Cooldown (LeetCode 309)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int maxProfitCooldown(const vector<int>& prices) {
    if (prices.size() <= 1) return 0;
    int hold = -prices[0], sold = 0, rest = 0;
    for (size_t i = 1; i < prices.size(); i++) {
      int p = prices[i], prevSold = sold;
      // [KEY IDEA] Tri-state machine with mandatory 1-day rest after sell:
      sold = hold + p;
      hold = max(hold, rest - p);
      rest = max(rest, prevSold);
    }
    return max(sold, rest);
  }
  ```
- **Interval DP: Burst Balloons (LeetCode 312)**: $\mathcal{O}(N^3)$ Time | $\mathcal{O}(N^2)$ Space
  ```cpp
  int maxCoins(const vector<int>& nums) {
    int n = (int)nums.size();
    vector<int> arr(n + 2, 1);
    for (int i = 0; i < n; i++) arr[i + 1] = nums[i];
    vector<vector<int>> dp(n + 2, vector<int>(n + 2, 0));
    for (int len = 1; len <= n; len++) {
      for (int l = 1; l <= n - len + 1; l++) {
        int r = l + len - 1;
        for (int k = l; k <= r; k++) {
          // [KEY IDEA] Interval DP: 'k' is chosen as the LAST balloon to burst in [l, r]:
          int coins = arr[l - 1] * arr[k] * arr[r + 1] + dp[l][k - 1] + dp[k + 1][r];
          dp[l][r] = max(dp[l][r], coins);
        }
      }
    }
    return dp[1][n];
  }
  ```

## 6. Bit Manipulation & Number Theory Math
### Bitwise Hacks & Idioms
- **Brian Kernighan's Algorithm (Number of 1 Bits - LeetCode 191)**: $\mathcal{O}(\text{set bits})$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int hammingWeight(uint32_t n) {
    int count = 0;
    while (n) {
      // [KEY IDEA] n & (n - 1) clears the lowest set bit in O(1) (C++20: std::popcount(n)):
      n &= (n - 1);
      count++;
    }
    return count;
  }
  ```
- **Single Number via XOR Cancellation (LeetCode 136)**: $\mathcal{O}(N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  int singleNumber(const vector<int>& nums) {
    int unique = 0;
    for (int num : nums) {
      // [KEY IDEA] XOR cancellation: x ^ x = 0 leaves only the unique element:
      unique ^= num;
    }
    return unique;
  }
  ```
- **Subset Generation via Bitmasking**: $\mathcal{O}(2^N \times N)$ Time | $\mathcal{O}(1)$ Extra Space
  ```cpp
  vector<vector<int>> subsetsBitmask(const vector<int>& nums) {
    int n = (int)nums.size();
    vector<vector<int>> res;
    for (int mask = 0; mask < (1 << n); mask++) {
      vector<int> cur;
      // [KEY IDEA] Test if i-th bit is set to include element in current subset:
      for (int i = 0; i < n; i++) if (mask & (1 << i)) cur.push_back(nums[i]);
      res.push_back(move(cur));
    }
    return res;
  }
  ```
### Number Theory & Prime Mathematics
- **Euclidean GCD & Overflow-Safe LCM**: $\mathcal{O}(\log(\min(A, B)))$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  long long gcdVal(long long a, long long b) {
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
  }
  long long lcmVal(long long a, long long b) {
    if (a == 0 || b == 0) return 0;
    // [KEY IDEA] Divide first by GCD before multiplying (C++17: std::gcd / std::lcm):
    return (a / gcdVal(a, b)) * b;
  }
  ```
- **Sieve of Eratosthenes (Count Primes - LeetCode 204)**: $\mathcal{O}(N \log(\log N))$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  int countPrimes(int n) {
    if (n <= 2) return 0;
    vector<uint8_t> prime(n, 1);
    prime[0] = prime[1] = 0;
    for (long long i = 2; i * i < n; i++) {
      if (prime[i]) {
        // [KEY IDEA] Start marking multiples from i * i up to n:
        for (long long j = [hl]i * i[/hl]; j < n; j += i) prime[j] = 0;
      }
    }
    return accumulate(prime.begin(), prime.end(), 0);
  }
  ```
- **Binary Fast Exponentiation (LeetCode 50 - `pow(x, n)`)**: $\mathcal{O}(\log N)$ Time | $\mathcal{O}(1)$ Space
  ```cpp
  double myPow(double x, int n) {
    long long exp = n;  // Avoids UB when negating INT_MIN!
    if (exp < 0) { x = 1.0 / x; exp = -exp; }
    double ans = 1.0;
    while (exp > 0) {
      // [KEY IDEA] Multiply x when LSB is 1, square x on each bit shift:
      if (exp & 1) ans *= x;
      x *= x;
      exp >>= 1;
    }
    return ans;
  }
  ```

## 7. Advanced String Matching & Parsing Patterns
### Knuth-Morris-Pratt (KMP) Algorithm (LeetCode 28)
- **Longest Proper Prefix which is also Suffix (LPS)**: $\mathcal{O}(M)$ Precomputation
- **Linear String Search**: $\mathcal{O}(N + M)$ Time | $\mathcal{O}(M)$ Space
  ```cpp
  vector<int> buildLPS(const string& pat) {
    vector<int> lps(pat.size(), 0);
    int len = 0, i = 1;
    while (i < (int)pat.size()) {
      if (pat[i] == pat[len]) lps[i++] = ++len;
      else if (len != 0) len = lps[len - 1];
      else lps[i++] = 0;
    }
    return lps;
  }
  int strStrKMP(const string& haystack, const string& needle) {
    if (needle.empty()) return 0;
    auto lps = buildLPS(needle);
    int i = 0, j = 0;
    while (i < (int)haystack.size()) {
      if (haystack[i] == needle[j]) { i++; j++; }
      if (j == (int)needle.size()) return i - j;
      else if (i < (int)haystack.size() && haystack[i] != needle[j]) {
        // [KEY IDEA] On mismatch, backtrack pattern index via LPS without moving text pointer:
        if (j != 0) j = [hl]lps[j - 1][/hl];
        else i++;
      }
    }
    return -1;
  }
  ```
### Rabin-Karp Rolling Hash (Modulo-Safe)
- **Polynomial Rolling Hash Function**: Average $\mathcal{O}(N + M)$ Time | $\mathcal{O}(1)$ Extra Space
  ```cpp
  int rabinKarp(const string& text, const string& pat) {
    int n = (int)text.size(), m = (int)pat.size();
    if (m > n) return -1;
    const long long BASE = 256, MOD = 1'000'000'007LL;
    long long patHash = 0, winHash = 0, power = 1;
    for (int i = 0; i < m - 1; i++) power = (power * BASE) % MOD;
    for (int i = 0; i < m; i++) {
      patHash = (patHash * BASE + (unsigned char)pat[i]) % MOD;
      winHash = (winHash * BASE + (unsigned char)text[i]) % MOD;
    }
    for (int i = 0; i <= n - m; i++) {
      if (patHash == winHash && text.compare(i, m, pat) == 0) return i;
      if (i < n - m) {
        // [KEY IDEA] Add MOD before % so C++ remainder never turns negative:
        winHash = (winHash - (unsigned char)text[i] * power % MOD + MOD) % MOD;
        winHash = (winHash * BASE + (unsigned char)text[i + m]) % MOD;
      }
    }
    return -1;
  }
  ```
### Z-Algorithm (Linear Exact String Matching)
- **Z-Array Construction**: $Z[i]$ stores length of longest substring from $s[i]$ matching prefix of $s$: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  vector<int> buildZArray(const string& s) {
    int n = (int)s.size(), l = 0, r = 0;
    vector<int> z(n, 0);
    for (int i = 1; i < n; i++) {
      // [KEY IDEA] Reuse precomputed Z-values inside the current [L, R] Z-box:
      if (i <= r) z[i] = min(r - i + 1, z[i - l]);
      while (i + z[i] < n && s[z[i]] == s[i + z[i]]) z[i]++;
      if (i + z[i] - 1 > r) { l = i; r = i + z[i] - 1; }
    }
    return z;
  }
  ```
### Manacher's Linear Palindromic Algorithm (LeetCode 5)
- **Centering & Symmetry Radius Optimization**: $\mathcal{O}(N)$ Time | $\mathcal{O}(N)$ Space
  ```cpp
  string longestPalindromeManacher(const string& s) {
    if (s.size() < 2) return s;
    string t = "^#";
    for (char c : s) { t.push_back(c); t.push_back('#'); }
    t.push_back('$');
    vector<int> p(t.size(), 0);
    int center = 0, right = 0, maxLen = 0, centerIdx = 0;
    for (int i = 1; i < (int)t.size() - 1; i++) {
      int mirror = 2 * center - i;
      // [KEY IDEA] Mirror symmetry optimization: borrow radius from mirror across center:
      if (right > i) p[i] = min(right - i, p[mirror]);
      while (t[i + 1 + p[i]] == t[i - 1 - p[i]]) p[i]++;
      if (i + p[i] > right) { center = i; right = i + p[i]; }
      if (p[i] > maxLen) { maxLen = p[i]; centerIdx = i; }
    }
    return s.substr((centerIdx - 1 - maxLen) / 2, maxLen);
  }
  ```

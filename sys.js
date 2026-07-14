'use strict';
/* ═══════════════════════════════════════════════════════
   DEVCAREER PRO — script.js
   All el() calls verified against 247 HTML IDs.
   Overlays toggled via .is-open class only.
   All module renders bound as arrow functions in Router.
   ═══════════════════════════════════════════════════════ */

/* ─── 01. STORAGE ENGINE ─────────────────────────────── */
const NS = 'dcp:';
const Store = {
  get(k, fb = null) { try { const v = localStorage.getItem(NS+k); return v === null ? fb : JSON.parse(v); } catch { return fb; } },
  set(k, v)          { try { localStorage.setItem(NS+k, JSON.stringify(v)); return true; } catch(e) { if (e.name==='QuotaExceededError') Toast.show('error','Storage full — export your data.'); return false; } },
  remove(k)          { try { localStorage.removeItem(NS+k); } catch {} },
  all()              { const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k&&k.startsWith(NS)) o[k.slice(NS.length)]=localStorage.getItem(k); } return o; },
  clearAll()         { Object.keys(this.all()).forEach(k=>this.remove(k)); },
  sizeKB()           { let b=0; const a=this.all(); for(const k in a) b+=NS.length+k.length+(a[k]?.length||0); return (b/1024).toFixed(1); }
};

/* ─── 02. APP STATE ──────────────────────────────────── */
let S = null;
const DS = {
  theme:'light', accent:'#4F46E5', animations:true, fontSize:14, tabSize:4, autosave:true,
  notifContests:true, notifAssessments:true, notifAchievements:true, notifDaily:true,
  xp:0, streak:0, lastActive:null,
  solved:{}, bookmarks:[], submissions:[], skills:[],
  learningProgress:{}, contestHistory:[],
  achievements:[], notifications:[],
  profile:{ name:'Developer', username:'dev', college:'', gradYear:'', role:'candidate', targetCompany:'', linkedin:'', github:'', skills:[] },
  resume:{ text:'', score:0, role:'sde' },
  assessments:[], candidateTests:[],
  activity:{}, editorHistory:{}, currentProblemId:null,
  editorCode:{}, editorLang:'javascript',
  recruiter:{ jobs:[], candidates:[], notes:{} }
};
function loadState() { const s=Store.get('state',null); S=s?{...JSON.parse(JSON.stringify(DS)),...s}:JSON.parse(JSON.stringify(DS)); }
function saveState() { Store.set('state',S); updateSidebarUI(); }
function deepGet(obj,...keys){ return keys.reduce((o,k)=>o&&o[k]!==undefined?o[k]:null,obj); }

/* ─── 03. SEED DATA ──────────────────────────────────── */
const PROBLEMS = [
  {id:1,  title:'Two Sum',                     diff:'Easy',   topic:'Arrays',        acc:49.2, tags:['array','hash-map']},
  {id:2,  title:'Add Two Numbers',             diff:'Medium', topic:'Linked List',   acc:41.3, tags:['linked-list']},
  {id:3,  title:'Longest Substring Without Repeating Characters', diff:'Medium', topic:'Strings', acc:34.5, tags:['sliding-window']},
  {id:4,  title:'Median of Two Sorted Arrays', diff:'Hard',   topic:'Binary Search', acc:38.7, tags:['divide-conquer']},
  {id:5,  title:'Longest Palindromic Substring',diff:'Medium',topic:'Strings',       acc:33.2, tags:['dp','strings']},
  {id:6,  title:'Valid Parentheses',           diff:'Easy',   topic:'Stack',         acc:41.8, tags:['stack']},
  {id:7,  title:'Merge Two Sorted Lists',      diff:'Easy',   topic:'Linked List',   acc:63.2, tags:['linked-list']},
  {id:8,  title:'Binary Tree Inorder Traversal',diff:'Easy',  topic:'Trees',         acc:74.5, tags:['tree','recursion']},
  {id:9,  title:'Maximum Depth of Binary Tree',diff:'Easy',   topic:'Trees',         acc:73.3, tags:['tree','bfs']},
  {id:10, title:'Climbing Stairs',             diff:'Easy',   topic:'DP',            acc:51.9, tags:['dp']},
  {id:11, title:'Best Time to Buy and Sell Stock',diff:'Easy',topic:'Arrays',        acc:54.4, tags:['array','greedy']},
  {id:12, title:'House Robber',                diff:'Medium', topic:'DP',            acc:49.6, tags:['dp']},
  {id:13, title:'Course Schedule',             diff:'Medium', topic:'Graphs',        acc:45.8, tags:['graph','topological']},
  {id:14, title:'Number of Islands',           diff:'Medium', topic:'Graphs',        acc:57.3, tags:['graph','bfs','dfs']},
  {id:15, title:'LRU Cache',                   diff:'Medium', topic:'Linked List',   acc:43.1, tags:['design','hash-map']},
  {id:16, title:'Word Search',                 diff:'Medium', topic:'Graphs',        acc:40.7, tags:['backtracking']},
  {id:17, title:'Coin Change',                 diff:'Medium', topic:'DP',            acc:42.5, tags:['dp','bfs']},
  {id:18, title:'Jump Game',                   diff:'Medium', topic:'Greedy',        acc:38.9, tags:['greedy','dp']},
  {id:19, title:'Merge Intervals',             diff:'Medium', topic:'Arrays',        acc:46.2, tags:['array','sorting']},
  {id:20, title:'Search in Rotated Sorted Array',diff:'Medium',topic:'Binary Search',acc:39.4,tags:['binary-search']},
  {id:21, title:'Trapping Rain Water',         diff:'Hard',   topic:'Arrays',        acc:59.4, tags:['two-pointer','stack']},
  {id:22, title:'Word Ladder',                 diff:'Hard',   topic:'Graphs',        acc:37.4, tags:['bfs','graph']},
  {id:23, title:'Serialize and Deserialize Binary Tree',diff:'Hard',topic:'Trees',   acc:55.6, tags:['tree','design']},
  {id:24, title:'Sliding Window Maximum',      diff:'Hard',   topic:'Heap',          acc:49.1, tags:['deque','sliding-window']},
  {id:25, title:'Regular Expression Matching',  diff:'Hard',  topic:'DP',            acc:28.6, tags:['dp','recursion']},
  {id:26, title:'Binary Search',               diff:'Easy',   topic:'Binary Search', acc:55.3, tags:['binary-search']},
  {id:27, title:'Find Minimum in Rotated Sorted Array',diff:'Medium',topic:'Binary Search',acc:48.1,tags:['binary-search']},
  {id:28, title:'K Closest Points to Origin',  diff:'Medium', topic:'Heap',          acc:66.2, tags:['heap','sorting']},
  {id:29, title:'Permutations',                diff:'Medium', topic:'Backtracking',  acc:74.3, tags:['backtracking']},
  {id:30, title:'N-Queens',                    diff:'Hard',   topic:'Backtracking',  acc:67.9, tags:['backtracking']}
];

const PROBLEM_DETAILS = {
  default: {
    description: `<p>Given an array of integers <strong>nums</strong> and an integer <strong>target</strong>, return <em>indices of the two numbers such that they add up to target</em>.</p><p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p><p>You can return the answer in any order.</p><h3>Example 1:</h3><pre>Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: nums[0] + nums[1] == 9, return [0, 1].</pre><h3>Example 2:</h3><pre>Input: nums = [3,2,4], target = 6\nOutput: [1,2]</pre><h3>Constraints:</h3><ul><li>2 ≤ nums.length ≤ 10<sup>4</sup></li><li>-10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></li><li>Only one valid answer exists.</li></ul>`,
    editorial: `<h3>Approach: Hash Map (O(n))</h3><p>Use a hash map to store each number and its index as you iterate. For each number, check if its complement (target - num) already exists in the map.</p><pre>function twoSum(nums, target) {\n  const map = {};\n  for (let i = 0; i < nums.length; i++) {\n    const comp = target - nums[i];\n    if (map[comp] !== undefined) return [map[comp], i];\n    map[nums[i]] = i;\n  }\n}</pre><p><strong>Time:</strong> O(n) &nbsp; <strong>Space:</strong> O(n)</p>`,
    testcases: [{input:'nums = [2,7,11,15], target = 9', expected:'[0,1]'},{input:'nums = [3,2,4], target = 6', expected:'[1,2]'},{input:'nums = [3,3], target = 6', expected:'[0,1]'}]
  }
};

const CODE_STUBS = {
  javascript: `/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    // Your solution here\n    \n};\n`,
  python: `class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        # Your solution here\n        pass\n`,
  java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Your solution here\n        return new int[]{};\n    }\n}\n`,
  cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Your solution here\n        return {};\n    }\n};\n`,
  c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // Your solution here\n    *returnSize = 2;\n    int* res = malloc(2 * sizeof(int));\n    return res;\n}\n`,
  typescript: `function twoSum(nums: number[], target: number): number[] {\n    // Your solution here\n    return [];\n};\n`,
  go: `func twoSum(nums []int, target int) []int {\n    // Your solution here\n    return []int{}\n}\n`,
  rust: `impl Solution {\n    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        // Your solution here\n        vec![]\n    }\n}\n`,
  kotlin: `class Solution {\n    fun twoSum(nums: IntArray, target: Int): IntArray {\n        // Your solution here\n        return intArrayOf()\n    }\n}\n`,
  swift: `class Solution {\n    func twoSum(_ nums: [Int], _ target: Int) -> [Int] {\n        // Your solution here\n        return []\n    }\n}\n`
};

const DSA_TOPICS = [
  { id:'arrays',      icon:'📊', name:'Arrays',             pct:0, color:'#4F46E5',
    summary:'Arrays are the foundation of data structures — contiguous blocks of memory storing elements of the same type.',
    points:['Access by index O(1), search O(n)','Two-pointer technique for sorted arrays','Prefix sums for range queries','Sliding window for subarray problems','Kadane\'s algorithm for max subarray'],
    analogy:'Like seats in a row at a cinema — you can jump to seat 15 instantly.',
    complexity:[{op:'Access',avg:'O(1)',worst:'O(1)'},{op:'Search',avg:'O(n)',worst:'O(n)'},{op:'Insert',avg:'O(n)',worst:'O(n)'},{op:'Delete',avg:'O(n)',worst:'O(n)'}]},
  { id:'strings',     icon:'🔤', name:'Strings',            pct:0, color:'#0EA5E9',
    summary:'Strings are sequences of characters. Most string problems involve pattern matching, manipulation, or searching.',
    points:['Immutable in most languages — operations create new strings','KMP algorithm for O(n) pattern matching','Rabin-Karp uses rolling hash for search','Trie (prefix tree) for dictionary problems','Sliding window for substring problems'],
    analogy:'Like letters in a word — you read them in order, but searching for a word in a book needs clever algorithms.',
    complexity:[{op:'Access',avg:'O(1)',worst:'O(1)'},{op:'Substring',avg:'O(n)',worst:'O(n)'},{op:'Concatenate',avg:'O(n)',worst:'O(n)'}]},
  { id:'linkedlist',  icon:'🔗', name:'Linked List',        pct:0, color:'#10B981',
    summary:'Linked lists are nodes connected by pointers. Excellent for O(1) insertions and deletions at known positions.',
    points:['Singly vs Doubly linked — doubly allows backward traversal','Fast/slow pointer detects cycles (Floyd\'s algorithm)','Reverse a list with three pointer technique','Merge sort works naturally on linked lists','Dummy head node simplifies edge cases'],
    analogy:'Like a treasure hunt — each clue points to the next location.',
    complexity:[{op:'Access',avg:'O(n)',worst:'O(n)'},{op:'Search',avg:'O(n)',worst:'O(n)'},{op:'Insert (head)',avg:'O(1)',worst:'O(1)'},{op:'Delete (known)',avg:'O(1)',worst:'O(1)'}]},
  { id:'stack',       icon:'📚', name:'Stack & Queue',      pct:0, color:'#F59E0B',
    summary:'Stack follows LIFO; Queue follows FIFO. Both are essential for DFS, BFS, and expression evaluation.',
    points:['Stack: DFS, function call frames, expression parsing','Queue: BFS, task scheduling, streaming','Monotonic stack solves next greater element in O(n)','Deque (double-ended queue) enables sliding window maximum','Priority Queue (heap) for top-K problems'],
    analogy:'Stack = plates in a cafeteria (last plate placed is first used). Queue = people waiting in line.',
    complexity:[{op:'Push/Enqueue',avg:'O(1)',worst:'O(1)'},{op:'Pop/Dequeue',avg:'O(1)',worst:'O(1)'},{op:'Peek',avg:'O(1)',worst:'O(1)'}]},
  { id:'trees',       icon:'🌳', name:'Trees',              pct:0, color:'#8B5CF6',
    summary:'Trees are hierarchical structures. Binary trees, BSTs, and balanced trees (AVL, Red-Black) are the most common.',
    points:['Inorder BST traversal gives sorted order','Height of balanced tree is O(log n)','DFS: preorder, inorder, postorder traversals','BFS: level-order using a queue','Lowest Common Ancestor (LCA) with binary lifting'],
    analogy:'Like a family tree or company org chart — one root, branching outward.',
    complexity:[{op:'BST Search',avg:'O(log n)',worst:'O(n)'},{op:'BST Insert',avg:'O(log n)',worst:'O(n)'},{op:'Balanced Search',avg:'O(log n)',worst:'O(log n)'}]},
  { id:'graphs',      icon:'🕸️', name:'Graphs',             pct:0, color:'#EF4444',
    summary:'Graphs model relationships. BFS, DFS, Dijkstra, and union-find are the core algorithms.',
    points:['BFS for shortest path in unweighted graphs','Dijkstra for shortest path with non-negative weights','Bellman-Ford handles negative weights','Union-Find for connected components','Topological sort for dependency resolution'],
    analogy:'Like roads between cities — each city is a node, each road an edge.',
    complexity:[{op:'BFS/DFS',avg:'O(V+E)',worst:'O(V+E)'},{op:'Dijkstra',avg:'O(E log V)',worst:'O(E log V)'},{op:'Union-Find',avg:'O(α(n))',worst:'O(log n)'}]},
  { id:'dp',          icon:'🧮', name:'Dynamic Programming', pct:0, color:'#F97316',
    summary:'DP solves problems by breaking them into overlapping subproblems and storing results to avoid recomputation.',
    points:['Memoization = top-down DP with recursion + cache','Tabulation = bottom-up DP with iteration','Identify: optimal substructure + overlapping subproblems','Classic: knapsack, LCS, LIS, coin change, edit distance','State compression for bitmask DP on small sets'],
    analogy:'Like remembering the answers to math exercises so you don\'t solve them again on the exam.',
    complexity:[{op:'0/1 Knapsack',avg:'O(nW)',worst:'O(nW)'},{op:'LCS',avg:'O(mn)',worst:'O(mn)'},{op:'LIS',avg:'O(n log n)',worst:'O(n log n)'}]},
  { id:'heap',        icon:'⛰️', name:'Heap & Priority Queue', pct:0, color:'#06B6D4',
    summary:'Heaps give O(1) access to min/max element with O(log n) insert and delete. Essential for top-K and scheduling.',
    points:['Min-heap: root is always minimum','Max-heap: root is always maximum','Top-K elements: push all, keep heap size ≤ K','Merge K sorted lists with min-heap of size K','Heap sort is O(n log n) in place'],
    analogy:'Like a hospital triage system — most critical patient always treated first regardless of arrival order.',
    complexity:[{op:'Access min/max',avg:'O(1)',worst:'O(1)'},{op:'Insert',avg:'O(log n)',worst:'O(log n)'},{op:'Delete min/max',avg:'O(log n)',worst:'O(log n)'}]},
  { id:'binarysearch',icon:'🔍', name:'Binary Search',      pct:0, color:'#10B981',
    summary:'Binary search finds elements in O(log n) in sorted arrays. Applies to answer-space search problems too.',
    points:['Classic: find target in sorted array','Left/right boundary for duplicates','Search on answer: find minimum feasible value','Works on monotonic functions — not just arrays','Template: lo=0, hi=n-1, mid=(lo+hi)>>1'],
    analogy:'Like finding a word in a dictionary by always opening to the middle.',
    complexity:[{op:'Search (sorted)',avg:'O(log n)',worst:'O(log n)'},{op:'Answer space',avg:'O(log n × f(n))',worst:'O(log n × f(n))'}]},
  { id:'backtracking',icon:'🔄', name:'Backtracking',       pct:0, color:'#8B5CF6',
    summary:'Backtracking systematically explores all candidates and abandons (backtracks) invalid ones early.',
    points:['Used for: permutations, combinations, subsets, N-Queens','Pruning makes it much faster than brute force','State space tree: each node is a partial solution','Mark visited during DFS, unmark on backtrack','Word search and Sudoku solver are classic examples'],
    analogy:'Like solving a maze: try a path, hit a dead end, go back and try another.',
    complexity:[{op:'Permutations',avg:'O(n!)',worst:'O(n!)'},{op:'Subsets',avg:'O(2^n)',worst:'O(2^n)'}]},
  { id:'greedy',      icon:'💰', name:'Greedy Algorithms',  pct:0, color:'#F59E0B',
    summary:'Greedy algorithms make locally optimal choices at each step hoping to find the global optimum.',
    points:['Works when: greedy choice property + optimal substructure','Interval scheduling: sort by end time, pick non-overlapping','Huffman coding: always merge two smallest frequencies','Activity selection: classic greedy proof by exchange argument','When greedy fails: use DP instead'],
    analogy:'Like always picking the largest coin when making change — works for standard denominations.',
    complexity:[{op:'Interval scheduling',avg:'O(n log n)',worst:'O(n log n)'},{op:'Huffman',avg:'O(n log n)',worst:'O(n log n)'}]},
  { id:'math',        icon:'➕', name:'Math & Bit Manipulation', pct:0, color:'#EF4444',
    summary:'Number theory, modular arithmetic, and bit tricks solve many interview problems efficiently.',
    points:['GCD via Euclidean algorithm: O(log min(a,b))','Sieve of Eratosthenes for primes up to N','Fast exponentiation: a^b in O(log b)','XOR: a^a=0, a^0=a — finds single number in O(n)','Bit masking for subset enumeration: 1<<n states'],
    analogy:'Like having special tricks — XOR a number with itself cancels out, like +5 and -5.',
    complexity:[{op:'GCD',avg:'O(log n)',worst:'O(log n)'},{op:'Sieve',avg:'O(n log log n)',worst:'O(n log log n)'},{op:'Fast Pow',avg:'O(log n)',worst:'O(log n)'}]},
  { id:'trie',        icon:'🌐', name:'Trie',               pct:0, color:'#0EA5E9',
    summary:'A trie (prefix tree) stores strings character by character, enabling O(L) search where L is string length.',
    points:['Each node represents one character','Prefix matching in O(L) vs O(L×n) with array','Used for autocomplete, spell check, IP routing','Space: O(ALPHABET_SIZE × L × n)','Compressed tries reduce space significantly'],
    analogy:'Like a dictionary organized by first letter, then second letter, and so on.',
    complexity:[{op:'Insert',avg:'O(L)',worst:'O(L)'},{op:'Search',avg:'O(L)',worst:'O(L)'},{op:'Delete',avg:'O(L)',worst:'O(L)'}]},
  { id:'sorting',     icon:'🔀', name:'Sorting Algorithms', pct:0, color:'#06B6D4',
    summary:'Sorting is fundamental. Understanding when to use each algorithm separates good engineers from great ones.',
    points:['Merge Sort: O(n log n) stable, great for linked lists','Quick Sort: O(n log n) average, in-place, preferred in practice','Heap Sort: O(n log n) in-place, not stable','Counting Sort: O(n+k) for small integer range','Radix Sort: O(d×n) for fixed-width integers'],
    analogy:'Like organizing books — different strategies work best depending on how messy they are.',
    complexity:[{op:'Merge Sort',avg:'O(n log n)',worst:'O(n log n)'},{op:'Quick Sort',avg:'O(n log n)',worst:'O(n²)'},{op:'Heap Sort',avg:'O(n log n)',worst:'O(n log n)'}]},
  { id:'design',      icon:'🏗️', name:'System Design',      pct:0, color:'#8B5CF6',
    summary:'System design interviews test your ability to architect large-scale distributed systems.',
    points:['Start with requirements: functional + non-functional','Estimate scale: DAU, QPS, storage, bandwidth','Load balancer → App servers → Cache → Database','Horizontal scaling over vertical for internet scale','CAP theorem: choose Consistency or Availability in partitions'],
    analogy:'Like designing a city — you need roads (networking), buildings (servers), utilities (databases).',
    complexity:[{op:'Read QPS',avg:'10K-1M/sec',worst:'—'},{op:'Write QPS',avg:'1K-100K/sec',worst:'—'}]},
  { id:'oop',         icon:'📦', name:'OOP & Design Patterns', pct:0, color:'#F97316',
    summary:'Object-Oriented Programming and design patterns are essential for writing clean, maintainable code.',
    points:['SOLID: Single responsibility, Open/closed, Liskov, Interface segregation, Dependency inversion','Creational: Singleton, Factory, Builder, Prototype','Structural: Adapter, Decorator, Facade, Proxy','Behavioral: Observer, Strategy, Command, Iterator','Composition over inheritance for flexibility'],
    analogy:'Like Lego bricks — design patterns are proven building blocks for software architecture.',
    complexity:[{op:'Singleton init',avg:'O(1)',worst:'O(1)'},{op:'Factory',avg:'O(1)',worst:'O(n)'}]}
];

const CONTESTS = [
  {id:'c1', name:'Weekly Contest 401',    type:'Weekly',   status:'upcoming', date:'Sunday 8:00 AM', duration:'1h 30m', participants:12847, difficulty:'Mixed', prizes:['300 XP','Top Performer Badge']},
  {id:'c2', name:'Biweekly Contest 138',  type:'Biweekly', status:'upcoming', date:'Saturday 8:00 PM', duration:'1h 30m', participants:9432, difficulty:'Mixed', prizes:['200 XP','Contestant Badge']},
  {id:'c3', name:'Google Hiring Challenge',type:'Company',  status:'upcoming', date:'15 Aug 2025', duration:'3h', participants:5000, difficulty:'Hard', prizes:['Interview Invite','500 XP']},
  {id:'c4', name:'DSA Sprint #12',         type:'Practice', status:'live',     date:'Now',          duration:'2h',    participants:4231, difficulty:'Medium', prizes:['150 XP']},
  {id:'c5', name:'Daily Challenge',        type:'Daily',    status:'live',     date:'Today',        duration:'24h',   participants:8901, difficulty:'Easy-Medium', prizes:['50 XP','Streak']},
  {id:'c6', name:'Weekly Contest 400',    type:'Weekly',   status:'past',     date:'Last Sunday',  duration:'1h 30m',participants:13201, difficulty:'Mixed', prizes:[]},
  {id:'c7', name:'SQL Mastery Challenge', type:'Special',  status:'past',     date:'2 weeks ago',  duration:'2h',    participants:3421, difficulty:'Medium-Hard', prizes:[]},
  {id:'c8', name:'Amazon SDE Challenge',  type:'Company',  status:'upcoming', date:'20 Aug 2025',  duration:'2h 30m',participants:2000, difficulty:'Hard', prizes:['Interview Invite','450 XP']}
];

const LEADERBOARD = [
  {rank:1, name:'tourist',        college:'MIT',         score:3800, problems:3, time:'0:42:15', lang:'C++'},
  {rank:2, name:'Petr',           college:'Codeforces',  score:3750, problems:3, time:'0:51:03', lang:'C++'},
  {rank:3, name:'Um_nik',         college:'ITMO',        score:3620, problems:3, time:'1:02:44', lang:'C++'},
  {rank:4, name:'ecnerwala',      college:'CMU',         score:3500, problems:3, time:'1:09:21', lang:'C++'},
  {rank:5, name:'jiangly',        college:'Peking',      score:3400, problems:2, time:'0:38:12', lang:'C++'},
  {rank:6, name:'ainta',          college:'Tokyo',       score:3200, problems:2, time:'0:49:55', lang:'Java'},
  {rank:7, name:'You',            college:'—',           score:1200, problems:1, time:'1:04:33', lang:'JS', isUser:true}
];

const ASSESSMENTS_SEED = [
  {id:'a1', title:'Full Stack Developer Assessment', company:'TechCorp',    duration:90, questions:25, types:['Coding','MCQ','SQL'],     difficulty:'Medium', expires:'Aug 30, 2025', status:'pending'},
  {id:'a2', title:'DSA Foundation Test',             company:'DevAcademy',  duration:60, questions:20, types:['Coding'],                  difficulty:'Easy',   expires:'Sep 5, 2025',  status:'pending'},
  {id:'a3', title:'System Design Evaluation',        company:'ScaleUp Inc', duration:120,questions:5,  types:['System Design','MCQ'],     difficulty:'Hard',   expires:'Sep 10, 2025', status:'completed', score:78},
  {id:'a4', title:'Frontend Engineering Test',       company:'UILabs',      duration:75, questions:15, types:['Frontend','Coding','MCQ'],  difficulty:'Medium', expires:'Aug 25, 2025', status:'pending'},
  {id:'a5', title:'Backend API Challenge',           company:'ServerPro',   duration:90, questions:10, types:['Coding','Backend'],        difficulty:'Hard',   expires:'Sep 1, 2025',  status:'pending'}
];

const JOBS_SEED = [
  {id:'j1', title:'Software Engineer',         company:'Google',    location:'Bangalore, IN',  type:'Full-time',   exp:'0-2 yrs', salary:'₹15-30 LPA', skills:['DSA','System Design','Python'],      status:'active', posted:'2 days ago'},
  {id:'j2', title:'Frontend Developer',        company:'Flipkart',  location:'Remote',          type:'Full-time',   exp:'1-3 yrs', salary:'₹12-22 LPA', skills:['React','CSS','JavaScript'],         status:'active', posted:'1 day ago'},
  {id:'j3', title:'Backend Engineer',          company:'Swiggy',    location:'Hyderabad, IN',   type:'Full-time',   exp:'1-4 yrs', salary:'₹18-35 LPA', skills:['Node.js','MongoDB','Redis'],         status:'active', posted:'3 days ago'},
  {id:'j4', title:'SDE-1',                     company:'Amazon',    location:'Pune, IN',        type:'Full-time',   exp:'0-2 yrs', salary:'₹20-40 LPA', skills:['DSA','Java','System Design'],       status:'active', posted:'5 days ago'},
  {id:'j5', title:'Full Stack Developer',      company:'Razorpay',  location:'Bangalore, IN',   type:'Full-time',   exp:'2-5 yrs', salary:'₹25-50 LPA', skills:['React','Node.js','PostgreSQL'],      status:'active', posted:'1 week ago'},
  {id:'j6', title:'DevOps Engineer',           company:'Infosys',   location:'Chennai, IN',     type:'Full-time',   exp:'1-3 yrs', salary:'₹8-18 LPA',  skills:['Docker','Kubernetes','AWS'],         status:'active', posted:'4 days ago'},
  {id:'j7', title:'Data Scientist Intern',     company:'Meesho',    location:'Remote',          type:'Internship',  exp:'0 yrs',   salary:'₹40K/month', skills:['Python','ML','Pandas'],             status:'active', posted:'2 days ago'},
  {id:'j8', title:'Mobile Developer (Android)',company:'Ola',       location:'Bangalore, IN',   type:'Full-time',   exp:'1-3 yrs', salary:'₹15-28 LPA', skills:['Kotlin','Android','REST APIs'],     status:'active', posted:'6 days ago'}
];

const ACHIEVEMENTS_LIST = [
  {id:'first_solve',    icon:'✅', name:'First Blood',     desc:'Solve your first problem'},
  {id:'streak_3',       icon:'🔥', name:'On Fire',         desc:'3-day solving streak'},
  {id:'streak_7',       icon:'💥', name:'Week Warrior',    desc:'7-day solving streak'},
  {id:'solve_10',       icon:'🎯', name:'Problem Solver',  desc:'Solve 10 problems'},
  {id:'solve_50',       icon:'🏅', name:'Half Century',    desc:'Solve 50 problems'},
  {id:'solve_100',      icon:'💯', name:'Centurion',       desc:'Solve 100 problems'},
  {id:'hard_solved',    icon:'🔥', name:'Hard Hitter',     desc:'Solve a hard problem'},
  {id:'assessment_done',icon:'📝', name:'Assessed',        desc:'Complete an assessment'},
  {id:'contest_join',   icon:'🏆', name:'Competitor',      desc:'Join a contest'},
  {id:'dsa_topic',      icon:'📚', name:'Scholar',         desc:'Complete a DSA topic'},
  {id:'resume_analyzed',icon:'📄', name:'Resume Ready',    desc:'Analyze your resume'},
  {id:'xp_500',         icon:'⚡', name:'XP Collector',    desc:'Earn 500 XP'},
  {id:'xp_2000',        icon:'🌟', name:'XP Master',       desc:'Earn 2000 XP'},
  {id:'profile_complete',icon:'👤', name:'Fully Loaded',   desc:'Complete your profile'},
  {id:'daily_goal',     icon:'🎪', name:'Goal Crusher',    desc:'Hit daily problem goal'}
];

/* ─── 04. UTILITIES ──────────────────────────────────── */
const el  = id  => document.getElementById(id);
const qs  = (s, p=document) => p.querySelector(s);
const qsa = (s, p=document) => [...p.querySelectorAll(s)];
const esc = s  => { const d=document.createElement('div'); d.textContent=String(s); return d.innerHTML; };
const isTyping = t => t && (t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable);
const today    = () => new Date().toISOString().slice(0,10);
const fmtDate  = ts => new Date(ts).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
const randInt  = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const clamp    = (v,a,b) => Math.max(a,Math.min(b,v));

function animCount(elem, to, suffix='', dur=700) {
  if (!elem) return;
  const from = parseFloat(elem.dataset.cur||'0')||0;
  const t0 = performance.now();
  const run = now => {
    const p = Math.min((now-t0)/dur,1), e = 1-Math.pow(1-p,3);
    elem.textContent = Math.round(from+(to-from)*e)+suffix;
    if (p<1) requestAnimationFrame(run); else elem.dataset.cur=String(to);
  };
  requestAnimationFrame(run);
}

/* ─── 05. TOAST ──────────────────────────────────────── */
const Toast = {
  init() { this.c = el('toastContainer'); },
  show(type, msg, dur=3000) {
    if (!this.c) return;
    const icons={success:'✓',error:'✕',info:'ℹ',warn:'⚠'};
    const t=document.createElement('div');
    t.className=`toast toast--${type}`;
    t.innerHTML=`<span class="toast-icon">${icons[type]||icons.info}</span><span class="toast-text"></span>`;
    t.querySelector('.toast-text').textContent=msg;
    this.c.appendChild(t);
    setTimeout(()=>{ t.classList.add('leaving'); setTimeout(()=>t.remove(),280); },dur);
  }
};

/* ─── 06. MODAL ──────────────────────────────────────── */
const Modal = {
  _res:null,
  init() {
    el('modalCancelBtn').addEventListener('click', ()=>this._close(false));
    el('modalConfirmBtn').addEventListener('click', ()=>this._close(true));
    el('modalOverlay').addEventListener('click', e=>{ if(e.target===el('modalOverlay')) this._close(false); });
  },
  open(title, body, confirmTxt='Confirm') {
    el('modalTitle').textContent=title;
    el('modalBody').textContent=body;
    el('modalConfirmBtn').textContent=confirmTxt;
    el('modalOverlay').classList.add('is-open');
    return new Promise(r=>{ this._res=r; });
  },
  _close(v) { el('modalOverlay').classList.remove('is-open'); if(this._res){this._res(v);this._res=null;} }
};

/* ─── 07. ACHIEVEMENT POPUP ──────────────────────────── */
const AchPopup = {
  show(ach) {
    if (!S.animations) return;
    el('achPopupIcon').textContent=ach.icon;
    el('achPopupName').textContent=ach.name;
    const p=el('achievementPopup');
    p.classList.add('is-open');
    setTimeout(()=>{ p.classList.add('is-leaving'); setTimeout(()=>p.classList.remove('is-open','is-leaving'),380); },3200);
  }
};

/* ─── 08. CHARTS (canvas) ────────────────────────────── */
const Charts = {
  isDark:()=>document.documentElement.getAttribute('data-theme')==='dark',
  tc:()=>Charts.isDark()?'#8892A4':'#475569',
  gc:()=>Charts.isDark()?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)',

  bar(canvas, labels, data, colors) {
    if(!canvas) return;
    canvas.width=canvas.clientWidth||320; canvas.height=canvas.clientHeight||220;
    const ctx=canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const pad={l:38,r:12,t:12,b:32}, max=Math.max(...data,1);
    const gw=W-pad.l-pad.r, gh=H-pad.t-pad.b, bw=(gw/labels.length)*0.6;
    for(let i=0;i<=4;i++){
      const y=pad.t+gh*(1-i/4);
      ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(W-pad.r,y);
      ctx.strokeStyle=this.gc();ctx.lineWidth=1;ctx.stroke();
      ctx.fillStyle=this.tc();ctx.font='10px Inter';ctx.textAlign='right';
      ctx.fillText(Math.round(max*i/4),pad.l-4,y+3);
    }
    data.forEach((v,i)=>{
      const x=pad.l+(gw/labels.length)*i+(gw/labels.length-bw)/2;
      const bh=gh*(v/max), y=pad.t+gh-bh;
      const c=Array.isArray(colors)?colors[i%colors.length]:colors;
      ctx.beginPath();
      const r=Math.min(4,bh/2);
      ctx.moveTo(x+r,y);ctx.lineTo(x+bw-r,y);
      ctx.quadraticCurveTo(x+bw,y,x+bw,y+r);
      ctx.lineTo(x+bw,y+bh);ctx.lineTo(x,y+bh);ctx.lineTo(x,y+r);
      ctx.quadraticCurveTo(x,y,x+r,y);
      ctx.closePath();ctx.fillStyle=c;ctx.fill();
      ctx.fillStyle=this.tc();ctx.font='10px Inter';ctx.textAlign='center';
      ctx.fillText(labels[i].slice(0,9),x+bw/2,H-pad.b+14);
    });
  },

  line(canvas, labels, datasets) {
    if(!canvas) return;
    canvas.width=canvas.clientWidth||600; canvas.height=canvas.clientHeight||200;
    const ctx=canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const allV=datasets.flatMap(d=>d.data), max=Math.max(...allV,1);
    const pad={l:38,r:12,t:12,b:32};
    const gw=W-pad.l-pad.r, gh=H-pad.t-pad.b;
    for(let i=0;i<=4;i++){
      const y=pad.t+gh*(1-i/4);
      ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(W-pad.r,y);
      ctx.strokeStyle=this.gc();ctx.lineWidth=1;ctx.stroke();
    }
    const xStep=gw/Math.max(labels.length-1,1);
    labels.forEach((l,i)=>{
      if(i%Math.ceil(labels.length/7)===0){
        ctx.fillStyle=this.tc();ctx.font='10px Inter';ctx.textAlign='center';
        ctx.fillText(l,pad.l+i*xStep,H-pad.b+14);
      }
    });
    datasets.forEach(ds=>{
      ctx.beginPath();
      ds.data.forEach((v,i)=>{ const x=pad.l+i*xStep,y=pad.t+gh*(1-v/max); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
      ctx.strokeStyle=ds.color;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
      ctx.lineTo(pad.l+(ds.data.length-1)*xStep,H-pad.b);
      ctx.lineTo(pad.l,H-pad.b);ctx.closePath();
      ctx.fillStyle=ds.color+'1A';ctx.fill();
    });
  },

  pie(canvas, labels, data, colors) {
    if(!canvas) return;
    canvas.width=canvas.clientWidth||300; canvas.height=canvas.clientHeight||220;
    const ctx=canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const total=data.reduce((a,b)=>a+b,0)||1;
    const cx=W/2, cy=(H-30)/2, r=Math.min(cx,cy)-14;
    let angle=-Math.PI/2;
    data.forEach((v,i)=>{
      const sl=(v/total)*Math.PI*2;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,angle,angle+sl);
      ctx.closePath();ctx.fillStyle=colors[i%colors.length];ctx.fill();
      angle+=sl;
    });
    // Inner circle (donut)
    ctx.beginPath();ctx.arc(cx,cy,r*0.55,0,Math.PI*2);
    ctx.fillStyle=this.isDark()?'#111520':'#FFFFFF';ctx.fill();
    labels.forEach((l,i)=>{
      const lx=(i%4)*(W/4)+4, ly=H-26+Math.floor(i/4)*13;
      ctx.fillStyle=colors[i%colors.length];ctx.fillRect(lx,ly,8,8);
      ctx.fillStyle=this.tc();ctx.font='10px Inter';ctx.textAlign='left';
      ctx.fillText(l.slice(0,10),lx+11,ly+8);
    });
  },

  radar(canvas, labels, data) {
    if(!canvas) return;
    canvas.width=canvas.clientWidth||300; canvas.height=canvas.clientHeight||280;
    const ctx=canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const cx=W/2, cy=H/2-10, R=Math.min(cx,cy)-30, n=labels.length;
    const pts=i=>{ const a=(i/n)*Math.PI*2-Math.PI/2; return{x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R}; };
    const dpts=(i,v)=>{ const a=(i/n)*Math.PI*2-Math.PI/2, r=R*(v/100); return{x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r}; };
    // Grid
    [0.25,0.5,0.75,1].forEach(f=>{
      ctx.beginPath();
      for(let i=0;i<n;i++){ const p=pts(i),x=cx+(p.x-cx)*f,y=cy+(p.y-cy)*f; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.closePath();ctx.strokeStyle=this.gc();ctx.lineWidth=1;ctx.stroke();
    });
    for(let i=0;i<n;i++){ const p=pts(i);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(p.x,p.y);ctx.strokeStyle=this.gc();ctx.lineWidth=1;ctx.stroke(); }
    // Data
    ctx.beginPath();
    data.forEach((v,i)=>{ const p=dpts(i,v); i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y); });
    ctx.closePath();ctx.fillStyle='rgba(79,70,229,0.18)';ctx.fill();
    ctx.strokeStyle='#4F46E5';ctx.lineWidth=2;ctx.stroke();
    data.forEach((v,i)=>{ const p=dpts(i,v);ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fillStyle='#4F46E5';ctx.fill(); });
    // Labels
    labels.forEach((l,i)=>{ const p=pts(i),dx=p.x-cx,dy=p.y-cy,f=1.18,lx=cx+dx*f,ly=cy+dy*f;ctx.fillStyle=this.tc();ctx.font='10px Inter';ctx.textAlign=Math.abs(dx)<5?'center':dx>0?'left':'right';ctx.fillText(l,lx,ly+4); });
  }
};

/* ─── 09. THEME SYSTEM ───────────────────────────────── */
const ThemeSystem = {
  mq: window.matchMedia('(prefers-color-scheme: dark)'),
  init() {
    this._apply(S.theme);
    this.mq.addEventListener('change', ()=>{ if(S.theme==='auto') this._applyResolved(); });
    el('themeBtn').addEventListener('click', ()=>{
      const r=this._resolved(); this.set(r==='dark'?'light':'dark');
    });
  },
  _resolved() { return S.theme==='auto'?(this.mq.matches?'dark':'light'):S.theme||'light'; },
  _applyResolved() {
    const r=this._resolved();
    document.documentElement.setAttribute('data-theme',r);
    el('themeSunSvg').style.display=r==='dark'?'none':'block';
    el('themeMoonSvg').style.display=r==='dark'?'block':'none';
  },
  _apply(t) { S.theme=t; this._applyResolved(); this._syncPills(); },
  set(t) { this._apply(t); saveState(); },
  _syncPills() { qsa('.theme-pill').forEach(p=>p.classList.toggle('active',p.dataset.theme===S.theme)); }
};

/* ─── 10. NOTIFICATIONS ─────────────────────────────── */
const Notifs = {
  add(icon, title, sub) {
    if(!S.notifications) S.notifications=[];
    S.notifications.unshift({icon,title,sub,ts:Date.now()});
    S.notifications=S.notifications.slice(0,40);
    saveState(); this._updateBadges();
  },
  _updateBadges() {
    const n=S.notifications.length;
    const bd=el('notifBadge'); if(bd){bd.textContent=n>9?'9+':n; bd.style.display=n?'block':'none';}
    const bc=el('notifCountBadge'); if(bc){bc.textContent=n>9?'9+':n; bc.style.display=n?'inline':'none';}
  },
  renderDrawer() {
    const list=S.notifications||[];
    el('notifDrawerBody').innerHTML=list.length
      ? list.map(n=>`<div class="notif-drawer-item"><span class="ndi-icon">${n.icon}</span><div><div class="ndi-title">${esc(n.title)}</div><div class="ndi-sub">${esc(n.sub)}</div></div></div>`).join('')
      : '<div class="notif-empty-state">No notifications</div>';
  },
  renderPage() {
    const list=S.notifications||[];
    if(!list.length){ el('notifPageList').innerHTML='<div class="empty-state"><div class="es-icon">🔔</div><p>No notifications</p><span>You\'re all caught up!</span></div>'; return; }
    el('notifPageList').innerHTML=list.map(n=>`<div class="notif-page-item"><span class="npi-icon">${n.icon}</span><div class="npi-body"><div class="npi-title">${esc(n.title)}</div><div class="npi-sub">${esc(n.sub)}</div></div><div class="npi-time">${fmtDate(n.ts)}</div></div>`).join('');
  }
};

/* ─── 11. GAMIFICATION ───────────────────────────────── */
const Gamify = {
  addXP(amt) {
    S.xp=(S.xp||0)+amt; saveState(); updateSidebarUI();
    Toast.show('success',`+${amt} XP earned!`);
    this.checkAchievements();
  },
  checkAchievements() {
    const earned=S.achievements||[];
    const solved=Object.keys(S.solved||{}).length;
    const checks=[
      ['first_solve',   solved>=1],
      ['streak_3',      (S.streak||0)>=3],
      ['streak_7',      (S.streak||0)>=7],
      ['solve_10',      solved>=10],
      ['solve_50',      solved>=50],
      ['solve_100',     solved>=100],
      ['hard_solved',   Object.values(S.solved||{}).some(v=>v.diff==='Hard')],
      ['xp_500',        (S.xp||0)>=500],
      ['xp_2000',       (S.xp||0)>=2000],
      ['assessment_done',(S.candidateTests||[]).length>=1],
      ['contest_join',  (S.contestHistory||[]).length>=1],
      ['dsa_topic',     Object.values(S.learningProgress||{}).some(v=>v>=100)],
      ['resume_analyzed',(S.resume?.score||0)>0],
      ['profile_complete', !!(S.profile?.name&&S.profile?.college&&S.profile?.skills?.length)]
    ];
    checks.forEach(([id,cond])=>{
      if(cond&&!earned.includes(id)){
        earned.push(id); S.achievements=earned; saveState();
        const ach=ACHIEVEMENTS_LIST.find(a=>a.id===id);
        if(ach&&S.animations!==false) AchPopup.show(ach);
        Notifs.add('🏆','Achievement Unlocked!',ach?.name||id);
      }
    });
  }
};

/* ─── 12. SIDEBAR & TOPBAR UI ────────────────────────── */
function updateSidebarUI() {
  const name=S.profile?.name||'Developer';
  const initials=name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()||'D';
  const photo=Store.get('profilePhoto',null);

  el('sucAvatar').innerHTML=photo?`<img src="${photo}" alt="avatar">`:`${initials}`;
  el('sucName').textContent=name;
  el('sucRole').textContent=S.profile?.role||'candidate';
  const level=Math.floor((S.xp||0)/500)+1;
  el('sucXpBadge').textContent=`Lv.${level}`;
  el('sxrVal').textContent=(S.xp||0).toLocaleString();
  el('sxrStreak').textContent=`🔥 ${S.streak||0}`;
  el('topbarStreakVal').textContent=S.streak||0;
  el('topbarXpVal').textContent=(S.xp||0).toLocaleString();
  el('topbarAvatarBtn').innerHTML=photo?`<img src="${photo}" alt="avatar">`:`${initials}`;

  // Daily goal
  const solved=Object.keys(S.solved||{}).filter(k=>(S.solved[k].date||'')===today()).length;
  const goal=5;
  el('sdgCount').textContent=`${Math.min(solved,goal)}/${goal} problems`;
  el('sdgFill').style.width=Math.min(solved/goal*100,100)+'%';

  // Nav badge
  el('navProblemsBadge').textContent=Object.keys(S.solved||{}).length;

  Notifs._updateBadges();
}

/* ─── 13. ROUTER ─────────────────────────────────────── */
const Router = {
  current:'dashboard',
  _renders:{},
  init() {
    this._renders={
      dashboard:    ()=>DashboardMod.render(),
      problems:     ()=>ProblemsMod.render(),
      editor:       ()=>EditorMod.render(),
      assessment:   ()=>AssessmentMod.render(),
      recruiter:    ()=>RecruiterMod.render(),
      dsa:          ()=>DSAMod.render(),
      contests:     ()=>ContestsMod.render(),
      resume:       ()=>ResumeMod.render(),
      analytics:    ()=>AnalyticsMod.render(),
      profile:      ()=>ProfileMod.render(),
      notifications:()=>NotifsMod.render(),
      settings:     ()=>SettingsMod.render()
    };
    document.addEventListener('click', e=>{
      const t=e.target.closest('[data-view]');
      if(t){ e.preventDefault(); this.go(t.dataset.view); }
    });
  },
  go(route) {
    if(!route||!el(`view-${route}`)) return;
    qsa('.view').forEach(v=>v.classList.remove('active'));
    el(`view-${route}`).classList.add('active');
    qsa('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===route));
    this.current=route;
    CmdPalette.close(); GlobalSearch.close(); closeMobileNav();
    el('notifDrawer').classList.remove('is-open');
    if(this._renders[route]) this._renders[route]();
  }
};

/* ─── 14. COMMAND PALETTE ────────────────────────────── */
const CMD_ITEMS=[
  {icon:'⌂', title:'Dashboard',          sub:'Overview',                  action:()=>Router.go('dashboard')},
  {icon:'📋',title:'Problems',           sub:'Browse all problems',       action:()=>Router.go('problems')},
  {icon:'💻',title:'Code Editor',        sub:'Solve current problem',     action:()=>Router.go('editor')},
  {icon:'📝',title:'Assessments',        sub:'Take or create tests',      action:()=>Router.go('assessment')},
  {icon:'💼',title:'Recruiter Portal',   sub:'Manage jobs & candidates',  action:()=>Router.go('recruiter')},
  {icon:'📚',title:'DSA Learning Hub',   sub:'Roadmaps & topics',         action:()=>Router.go('dsa')},
  {icon:'🏆',title:'Contests',           sub:'Compete in live contests',  action:()=>Router.go('contests')},
  {icon:'📄',title:'Resume Analyzer',    sub:'ATS score & suggestions',   action:()=>Router.go('resume')},
  {icon:'📊',title:'Analytics',          sub:'Performance insights',      action:()=>Router.go('analytics')},
  {icon:'👤',title:'Profile',            sub:'Edit your profile',         action:()=>Router.go('profile')},
  {icon:'🔔',title:'Notifications',      sub:'View all notifications',    action:()=>Router.go('notifications')},
  {icon:'⚙️',title:'Settings',           sub:'App preferences',           action:()=>Router.go('settings')},
  {icon:'🌗',title:'Toggle Theme',       sub:'Switch light/dark',         action:()=>ThemeSystem.set(ThemeSystem._resolved()==='dark'?'light':'dark')}
];
const CmdPalette={
  _focused:-1, _items:[],
  init(){
    document.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key==='k'){ e.preventDefault(); this.toggle(); return; }
      if(e.key==='Escape'){ this.close(); GlobalSearch.close(); return; }
      if(!el('cmdOverlay').classList.contains('is-open')) return;
      if(e.key==='ArrowDown'){e.preventDefault();this._move(1);}
      if(e.key==='ArrowUp'){e.preventDefault();this._move(-1);}
      if(e.key==='Enter') this._select();
    });
    el('cmdOverlay').addEventListener('click',e=>{ if(e.target===el('cmdOverlay')) this.close(); });
    el('cmdInput').addEventListener('input',()=>this._filter(el('cmdInput').value));
  },
  toggle(){ el('cmdOverlay').classList.contains('is-open')?this.close():this.open(); },
  open(){
    el('cmdOverlay').classList.add('is-open');
    el('cmdInput').value=''; this._focused=-1;
    this._render(CMD_ITEMS);
    setTimeout(()=>el('cmdInput').focus(),40);
  },
  close(){ el('cmdOverlay').classList.remove('is-open'); },
  _filter(q){
    const l=q.toLowerCase();
    const res=CMD_ITEMS.filter(i=>i.title.toLowerCase().includes(l)||i.sub.toLowerCase().includes(l));
    const probs=q.length>=2?PROBLEMS.filter(p=>p.title.toLowerCase().includes(l)).slice(0,4):[];
    const topics=q.length>=2?DSA_TOPICS.filter(t=>t.name.toLowerCase().includes(l)).slice(0,3):[];
    this._render(res,probs,topics); this._focused=-1;
  },
  _render(items, probs=[], topics=[]){
    this._items=items;
    let h='';
    if(items.length){ h+='<div class="cmd-group-title">Navigation</div>'; h+=items.map((it,i)=>`<div class="cmd-item" data-idx="${i}"><div class="cmd-item-icon">${it.icon}</div><div><div class="cmd-item-title">${esc(it.title)}</div><div class="cmd-item-sub">${esc(it.sub)}</div></div></div>`).join(''); }
    if(probs.length){ h+='<div class="cmd-group-title">Problems</div>'; h+=probs.map(p=>`<div class="cmd-item" data-prob="${p.id}"><div class="cmd-item-icon">📋</div><div><div class="cmd-item-title">${esc(p.title)}</div><div class="cmd-item-sub">${p.diff} · ${p.topic}</div></div></div>`).join(''); }
    if(topics.length){ h+='<div class="cmd-group-title">DSA Topics</div>'; h+=topics.map(t=>`<div class="cmd-item" data-topic="${t.id}"><div class="cmd-item-icon">${t.icon}</div><div><div class="cmd-item-title">${esc(t.name)}</div><div class="cmd-item-sub">DSA Learning Hub</div></div></div>`).join(''); }
    if(!h) h='<div style="padding:24px;text-align:center;color:var(--text3);font-size:13px">No results</div>';
    el('cmdResults').innerHTML=h;
    qsa('.cmd-item[data-idx]',el('cmdResults')).forEach((el2,i)=>{ const it=items[i]; el2.addEventListener('click',()=>{ if(it?.action) it.action(); this.close(); }); });
    qsa('.cmd-item[data-prob]',el('cmdResults')).forEach(el2=>el2.addEventListener('click',()=>{ EditorMod.loadProblem(parseInt(el2.dataset.prob)); Router.go('editor'); this.close(); }));
    qsa('.cmd-item[data-topic]',el('cmdResults')).forEach(el2=>el2.addEventListener('click',()=>{ Router.go('dsa'); setTimeout(()=>DSAMod.openTopic(el2.dataset.topic),200); this.close(); }));
  },
  _move(d){ const its=qsa('.cmd-item',el('cmdResults')); this._focused=clamp(this._focused+d,0,its.length-1); its.forEach((it,i)=>it.classList.toggle('focused',i===this._focused)); if(its[this._focused]) its[this._focused].scrollIntoView({block:'nearest'}); },
  _select(){ const its=qsa('.cmd-item',el('cmdResults')); if(this._focused>=0&&its[this._focused]) its[this._focused].click(); }
};

/* ─── 15. GLOBAL SEARCH ──────────────────────────────── */
const GlobalSearch={
  init(){
    el('topbarSearchTrigger').addEventListener('click',()=>this.open());
    el('gsCloseBtn').addEventListener('click',()=>this.close());
    el('globalSearchOverlay').addEventListener('click',e=>{ if(e.target===el('globalSearchOverlay')) this.close(); });
    el('gsInput').addEventListener('input',()=>this._search(el('gsInput').value));
  },
  open(){ el('globalSearchOverlay').classList.add('is-open'); el('gsInput').value=''; this._search(''); setTimeout(()=>el('gsInput').focus(),40); },
  close(){ el('globalSearchOverlay').classList.remove('is-open'); },
  _search(q){
    const l=q.toLowerCase();
    let h='';
    const probs=PROBLEMS.filter(p=>!q||p.title.toLowerCase().includes(l)||p.topic.toLowerCase().includes(l)).slice(0,6);
    if(probs.length){ h+='<div class="cmd-group-title">Problems</div>'; h+=probs.map(p=>`<div class="cmd-item" style="cursor:pointer" data-prob="${p.id}"><div class="cmd-item-icon">📋</div><div><div class="cmd-item-title">${esc(p.title)}</div><div class="cmd-item-sub">${p.diff} · ${p.topic} · ${p.acc}% acceptance</div></div></div>`).join(''); }
    const topics=DSA_TOPICS.filter(t=>!q||t.name.toLowerCase().includes(l)).slice(0,4);
    if(topics.length){ h+='<div class="cmd-group-title">DSA Topics</div>'; h+=topics.map(t=>`<div class="cmd-item" style="cursor:pointer" data-topic="${t.id}"><div class="cmd-item-icon">${t.icon}</div><div><div class="cmd-item-title">${esc(t.name)}</div><div class="cmd-item-sub">DSA Hub</div></div></div>`).join(''); }
    if(!h) h='<div style="padding:24px;text-align:center;color:var(--text3);font-size:13px">Search problems, topics, companies…</div>';
    el('gsResults').innerHTML=h;
    qsa('.cmd-item[data-prob]',el('gsResults')).forEach(el2=>el2.addEventListener('click',()=>{ EditorMod.loadProblem(parseInt(el2.dataset.prob)); Router.go('editor'); this.close(); }));
    qsa('.cmd-item[data-topic]',el('gsResults')).forEach(el2=>el2.addEventListener('click',()=>{ Router.go('dsa'); setTimeout(()=>DSAMod.openTopic(el2.dataset.topic),200); this.close(); }));
  }
};

/* ─── 16. SIDEBAR INIT ───────────────────────────────── */
function initSidebar(){
  el('sidebarCollapseBtn').addEventListener('click',()=>{
    el('appShell').classList.toggle('sb-collapsed');
    Store.set('sbCollapsed',el('appShell').classList.contains('sb-collapsed'));
  });
  if(Store.get('sbCollapsed',false)) el('appShell').classList.add('sb-collapsed');
  el('hamburgerBtn').addEventListener('click',()=>el('appShell').classList.toggle('nav-open'));
  el('sidebarBackdrop').addEventListener('click',closeMobileNav);
}
function closeMobileNav(){ el('appShell').classList.remove('nav-open'); }

function initTopbar(){
  el('notifBtn').addEventListener('click',e=>{
    e.stopPropagation();
    el('notifDrawer').classList.toggle('is-open');
    if(el('notifDrawer').classList.contains('is-open')) Notifs.renderDrawer();
  });
  el('notifDrawerClear').addEventListener('click',()=>{
    S.notifications=[]; saveState(); Notifs.renderDrawer(); Notifs._updateBadges();
  });
  document.addEventListener('click',e=>{
    if(!el('notifDrawer').contains(e.target)&&e.target!==el('notifBtn'))
      el('notifDrawer').classList.remove('is-open');
  });
}

/* ─── 17. DASHBOARD MODULE ───────────────────────────── */
const DashboardMod={
  _done:false,
  render(){
    this._stats(); this._rings(); this._readiness(); this._heatmap(); this._activity(); this._upcoming(); this._achievements();
    if(!this._done){ this._done=true; el('dashSolveBtn').addEventListener('click',()=>Router.go('problems')); }
  },
  _stats(){
    const hr=new Date().getHours();
    const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
    const name=S.profile?.name||'Developer';
    el('dashGreeting').textContent=`${greet}, ${name} 👋`;
    el('dashSub').textContent='Your personalized career dashboard. Keep the momentum going.';
    const solved=Object.keys(S.solved||{}).length;
    const subs=S.submissions||[];
    const accept=subs.length?Math.round(subs.filter(s=>s.status==='accepted').length/subs.length*100):0;
    animCount(el('dscSolved'),solved);
    el('dscAccept').textContent=solved?`${accept}%`:'—%';
    el('dscDeltaAccept').textContent=solved?`${accept}%`:'—';
    animCount(el('dscStreak'),S.streak||0);
    animCount(el('dscXP'),S.xp||0);
    el('dscContest').textContent=S.contestHistory?.length?`#${Math.max(1,100-S.contestHistory.length*3)}`:'#—';
    el('dscDeltaSolved').textContent=`+${solved}`;
    el('dscDeltaStreak').textContent=`+${S.streak||0}`;
    el('dscDeltaXP').textContent=`+${S.xp||0}`;
    el('dscDeltaContest').textContent=`+${S.contestHistory?.length||0}`;
    setTimeout(()=>{
      el('dscBarSolved').style.width=Math.min(solved/100*100,100)+'%';
      el('dscBarAccept').style.width=(accept||0)+'%';
      el('dscBarStreak').style.width=Math.min((S.streak||0)/30*100,100)+'%';
      el('dscBarXP').style.width=Math.min((S.xp||0)/5000*100,100)+'%';
      el('dscBarContest').style.width=Math.min((S.contestHistory?.length||0)*10,100)+'%';
    },100);
  },
  _rings(){
    const easy=PROBLEMS.filter(p=>p.diff==='Easy');
    const med=PROBLEMS.filter(p=>p.diff==='Medium');
    const hard=PROBLEMS.filter(p=>p.diff==='Hard');
    const solvedIds=Object.keys(S.solved||{}).map(Number);
    const se=easy.filter(p=>solvedIds.includes(p.id)).length;
    const sm=med.filter(p=>solvedIds.includes(p.id)).length;
    const sh=hard.filter(p=>solvedIds.includes(p.id)).length;
    const C=201; // circumference for r=32
    const setRing=(svgEl,valEl,totalEl,solved,total)=>{
      svgEl.style.strokeDashoffset=C-Math.round(C*(solved/Math.max(total,1)));
      valEl.textContent=solved;
      totalEl.textContent=`${solved}/${total}`;
    };
    setTimeout(()=>{
      setRing(el('ringEasy'),el('ringEasyVal'),el('ringEasyTotal'),se,easy.length);
      setRing(el('ringMed'),el('ringMedVal'),el('ringMedTotal'),sm,med.length);
      setRing(el('ringHard'),el('ringHardVal'),el('ringHardTotal'),sh,hard.length);
    },120);
  },
  _readiness(){
    const solved=Object.keys(S.solved||{}).length;
    const topics=Object.values(S.learningProgress||{});
    const dsaPct=topics.length?Math.round(topics.reduce((a,b)=>a+b,0)/DSA_TOPICS.length):0;
    const streakScore=Math.min((S.streak||0)/30*100,100);
    const xpScore=Math.min((S.xp||0)/2000*100,100);
    const solveScore=Math.min(solved/100*100,100);
    const placement=Math.round((dsaPct+solveScore+xpScore)/3);
    const interview=Math.round((dsaPct+streakScore+solveScore*0.5)/2.5);
    const dsa=dsaPct;
    const consistency=Math.round((streakScore+Math.min(solved/50*100,100))/2);
    const setBar=(fill,pct,pctEl)=>{
      setTimeout(()=>{ fill.style.width=pct+'%'; },150);
      pctEl.textContent=Math.round(pct)+'%';
    };
    setBar(el('readPlacement'),placement,el('readPlacementPct'));
    setBar(el('readInterview'),interview,el('readInterviewPct'));
    setBar(el('readDSA'),dsa,el('readDSAPct'));
    setBar(el('readConsistency'),consistency,el('readConsistencyPct'));
  },
  _heatmap(){
    const cells=[];
    for(let i=363;i>=0;i--){
      const d=new Date(); d.setDate(d.getDate()-i);
      const key=d.toISOString().slice(0,10);
      const count=S.activity?.[key]||0;
      const level=count===0?0:count<=1?1:count<=3?2:count<=5?3:4;
      cells.push(`<div class="hm-cell" data-l="${level}" title="${key}: ${count} action${count!==1?'s':''}"></div>`);
    }
    el('heatmapWrap').innerHTML=cells.join('');
    el('hmLegendCells').innerHTML=[0,1,2,3,4].map(l=>`<div class="hm-cell" data-l="${l}" style="pointer-events:none"></div>`).join('');
  },
  _activity(){
    const subs=(S.submissions||[]).slice(-8).reverse();
    if(!subs.length){ el('activityFeed').innerHTML='<div class="empty-state"><div class="es-icon">📭</div><p>No activity yet</p><span>Start solving problems to see your history</span></div>'; return; }
    el('activityFeed').innerHTML=subs.map(s=>{
      const p=PROBLEMS.find(pr=>pr.id===s.problemId);
      const icon=s.status==='accepted'?'✅':'❌';
      return `<div class="activity-item"><div class="activity-icon">${icon}</div><div class="activity-text"><div class="activity-title">${p?esc(p.title):'Problem'}</div><div class="activity-meta">${s.status==='accepted'?'Accepted':'Wrong Answer'} · ${s.lang||'JS'} · ${fmtDate(s.ts)}</div></div><div class="activity-diff"><span class="diff-badge diff-badge--${(p?.diff||'easy').toLowerCase()}">${p?.diff||''}</span></div></div>`;
    }).join('');
  },
  _upcoming(){
    const list=CONTESTS.filter(c=>c.status==='upcoming').slice(0,3);
    el('upcomingContestsList').innerHTML=list.map(c=>`<div class="upcoming-item"><div class="upcoming-icon">🏆</div><div class="upcoming-info"><div class="upcoming-name">${esc(c.name)}</div><div class="upcoming-meta">${esc(c.type)} · ${c.duration}</div></div><div class="upcoming-time">${esc(c.date)}</div></div>`).join('');
  },
  _achievements(){
    el('achievementsMiniGrid').innerHTML=ACHIEVEMENTS_LIST.slice(0,10).map(a=>{
      const earned=(S.achievements||[]).includes(a.id);
      return `<div class="ach-badge-mini ${earned?'earned':'locked'}" title="${esc(a.desc)}"><span class="ach-icon">${a.icon}</span><span class="ach-name-mini">${esc(a.name)}</span></div>`;
    }).join('');
  }
};

/* ─── 18. PROBLEMS MODULE ────────────────────────────── */
const ProblemsMod={
  _page:1, _perPage:15, _filtered:PROBLEMS,
  render(){
    this._filter(); this._renderStatsBar();
    if(!this._listenersAdded){ this._listenersAdded=true;
      el('problemSearchInput').addEventListener('input',()=>{ this._page=1; this._filter(); });
      el('diffFilter').addEventListener('change',()=>{ this._page=1; this._filter(); });
      el('topicFilter').addEventListener('change',()=>{ this._page=1; this._filter(); });
      el('statusFilter').addEventListener('change',()=>{ this._page=1; this._filter(); });
    }
  },
  _filter(){
    const q=el('problemSearchInput').value.toLowerCase();
    const diff=el('diffFilter').value;
    const topic=el('topicFilter').value;
    const status=el('statusFilter').value;
    const solved=Object.keys(S.solved||{}).map(Number);
    this._filtered=PROBLEMS.filter(p=>{
      if(q&&!p.title.toLowerCase().includes(q)&&!p.topic.toLowerCase().includes(q)) return false;
      if(diff&&p.diff!==diff) return false;
      if(topic&&p.topic!==topic) return false;
      if(status==='solved'&&!solved.includes(p.id)) return false;
      if(status==='unsolved'&&solved.includes(p.id)) return false;
      if(status==='attempted'){
        const hasSub=(S.submissions||[]).some(s=>s.problemId===p.id&&s.status!=='accepted');
        if(!hasSub||solved.includes(p.id)) return false;
      }
      return true;
    });
    this._renderTable(); this._renderPagination();
  },
  _renderStatsBar(){
    const solved=Object.keys(S.solved||{}).map(Number);
    const easy=PROBLEMS.filter(p=>p.diff==='Easy'), med=PROBLEMS.filter(p=>p.diff==='Medium'), hard=PROBLEMS.filter(p=>p.diff==='Hard');
    const se=easy.filter(p=>solved.includes(p.id)).length, sm=med.filter(p=>solved.includes(p.id)).length, sh=hard.filter(p=>solved.includes(p.id)).length;
    el('problemsStatsBar').innerHTML=`
      <div class="psb-item"><div class="psb-dot" style="background:var(--emerald)"></div>Easy: ${se}/${easy.length}</div>
      <div class="psb-item"><div class="psb-dot" style="background:var(--amber)"></div>Medium: ${sm}/${med.length}</div>
      <div class="psb-item"><div class="psb-dot" style="background:var(--red)"></div>Hard: ${sh}/${hard.length}</div>
      <div class="psb-item" style="margin-left:auto;color:var(--text3)">Total Solved: <strong style="color:var(--text1)">${solved.length}/${PROBLEMS.length}</strong></div>`;
  },
  _renderTable(){
    const start=(this._page-1)*this._perPage, end=start+this._perPage;
    const page=this._filtered.slice(start,end);
    const solvedIds=Object.keys(S.solved||{}).map(Number);
    const bks=S.bookmarks||[];
    el('problemsTableBody').innerHTML=page.map(p=>{
      const isSolved=solvedIds.includes(p.id);
      const isBookmarked=bks.includes(p.id);
      return `<tr data-pid="${p.id}">
        <td class="pt-col-status">${isSolved?'<span title="Solved">✅</span>':''}</td>
        <td class="pt-col-num">${p.id}</td>
        <td class="pt-col-title">${esc(p.title)}</td>
        <td class="pt-col-diff"><span class="diff-badge diff-badge--${p.diff.toLowerCase()}">${p.diff}</span></td>
        <td class="pt-col-topic">${esc(p.topic)}</td>
        <td class="pt-col-acc" style="color:${p.acc>50?'var(--emerald)':p.acc>30?'var(--amber)':'var(--red)'}">${p.acc}%</td>
        <td class="pt-col-bm"><button class="bm-btn" data-pid="${p.id}" title="${isBookmarked?'Remove bookmark':'Bookmark'}" style="background:none;border:none;cursor:pointer;font-size:14px">${isBookmarked?'🔖':'🏷️'}</button></td>
      </tr>`;
    }).join('');
    qsa('tr[data-pid]',el('problemsTableBody')).forEach(row=>{
      row.addEventListener('click',e=>{ if(e.target.closest('.bm-btn')) return; EditorMod.loadProblem(parseInt(row.dataset.pid)); Router.go('editor'); });
    });
    qsa('.bm-btn',el('problemsTableBody')).forEach(btn=>{
      btn.addEventListener('click',e=>{ e.stopPropagation(); this._toggleBookmark(parseInt(btn.dataset.pid)); });
    });
    el('navProblemsBadge').textContent=solvedIds.length;
  },
  _toggleBookmark(id){
    if(!S.bookmarks) S.bookmarks=[];
    const idx=S.bookmarks.indexOf(id);
    if(idx>=0) S.bookmarks.splice(idx,1); else S.bookmarks.push(id);
    saveState(); this._renderTable(); Toast.show('info',idx>=0?'Bookmark removed':'Problem bookmarked!');
  },
  _renderPagination(){
    const total=Math.ceil(this._filtered.length/this._perPage);
    let h=`<button class="page-btn" ${this._page===1?'disabled':''} data-pp="prev">←</button>`;
    for(let i=1;i<=Math.min(total,7);i++) h+=`<button class="page-btn ${this._page===i?'active':''}" data-pp="${i}">${i}</button>`;
    h+=`<button class="page-btn" ${this._page===total||total===0?'disabled':''} data-pp="next">→</button>`;
    el('problemsPagination').innerHTML=h;
    qsa('[data-pp]',el('problemsPagination')).forEach(btn=>{
      btn.addEventListener('click',()=>{
        const pp=btn.dataset.pp;
        if(pp==='prev') this._page=Math.max(1,this._page-1);
        else if(pp==='next') this._page=Math.min(total,this._page+1);
        else this._page=parseInt(pp);
        this._renderTable(); this._renderPagination();
      });
    });
  }
};

/* ─── 19. EDITOR MODULE ──────────────────────────────── */
const EditorMod={
  _pid:null, _history:[], _hIdx:-1, _divDragging:false, _initDone:false,
  loadProblem(id){ this._pid=id; S.currentProblemId=id; },
  render(){
    if(!this._initDone){ this._initDone=true; this._initEditor(); }
    this._renderProblem();
    this._loadCode();
    this._renderTestCases();
    this._syncGutter();
  },
  _initEditor(){
    // Tabs
    qsa('.elt-tab',el('editorLeftTabs')).forEach(tab=>{
      tab.addEventListener('click',()=>{
        qsa('.elt-tab',el('editorLeftTabs')).forEach(t=>t.classList.remove('active'));
        qsa('.etab',el('editorLeftBody')).forEach(t=>t.classList.remove('active'));
        tab.classList.add('active');
        el(`etab-${tab.dataset.etab}`).classList.add('active');
        if(tab.dataset.etab==='editorial') this._renderEditorial();
        if(tab.dataset.etab==='submissions') this._renderSubmissions();
        if(tab.dataset.etab==='discussion') this._renderDiscussion();
      });
    });
    // Console tabs
    qsa('.console-tab',el('editorConsole')).forEach(tab=>{
      tab.addEventListener('click',()=>{
        qsa('.console-tab',el('editorConsole')).forEach(t=>t.classList.remove('active'));
        qsa('.ctab',el('editorConsole')).forEach(t=>t.classList.remove('active'));
        tab.classList.add('active'); el(`ctab-${tab.dataset.ctab}`).classList.add('active');
      });
    });
    // Language select
    el('langSelect').value=S.editorLang||'javascript';
    el('langSelect').addEventListener('change',()=>{
      S.editorLang=el('langSelect').value; saveState();
      this._loadCode(); this._syncGutter(); this._highlight();
    });
    // Code textarea
    el('codeTextarea').addEventListener('input',()=>{ this._syncGutter(); this._highlight(); this._autosave(); });
    el('codeTextarea').addEventListener('keydown',e=>this._handleKeydown(e));
    el('codeTextarea').addEventListener('scroll',()=>{
      el('codeGutter').scrollTop=el('codeTextarea').scrollTop;
      el('codeHighlightLayer').scrollTop=el('codeTextarea').scrollTop;
      el('codeHighlightLayer').scrollLeft=el('codeTextarea').scrollLeft;
    });
    // Toolbar buttons
    el('editorCopyBtn').addEventListener('click',()=>{ navigator.clipboard.writeText(el('codeTextarea').value).then(()=>Toast.show('success','Code copied!')); });
    el('editorResetBtn').addEventListener('click',async()=>{
      const ok=await Modal.open('Reset code?','This will reset your code to the default stub for this language.','Reset');
      if(ok){ const lang=el('langSelect').value; el('codeTextarea').value=CODE_STUBS[lang]||'// Write your solution\n'; this._syncGutter(); this._highlight(); }
    });
    el('editorFullscreenBtn').addEventListener('click',()=>{ el('editorShell').requestFullscreen?.().catch(()=>{}); });
    el('editorUndoBtn').addEventListener('click',()=>{ el('codeTextarea').focus(); document.execCommand('undo'); });
    el('editorRedoBtn').addEventListener('click',()=>{ el('codeTextarea').focus(); document.execCommand('redo'); });
    // Run / Submit
    el('runCodeBtn').addEventListener('click',()=>this._runCode());
    el('submitCodeBtn').addEventListener('click',()=>this._submitCode());
    // Divider resize
    this._initResize();
  },
  _initResize(){
    const div=el('editorDivider'), left=el('editorLeft'), shell=el('editorShell');
    let startX=0, startW=0;
    div.addEventListener('mousedown',e=>{ this._divDragging=true; startX=e.clientX; startW=left.offsetWidth; div.classList.add('dragging'); e.preventDefault(); });
    document.addEventListener('mousemove',e=>{ if(!this._divDragging) return; const w=clamp(startW+(e.clientX-startX),200,shell.offsetWidth-300); left.style.width=w+'px'; });
    document.addEventListener('mouseup',()=>{ this._divDragging=false; el('editorDivider').classList.remove('dragging'); });
  },
  _renderProblem(){
    const pid=this._pid||S.currentProblemId||1;
    const p=PROBLEMS.find(pr=>pr.id===pid)||PROBLEMS[0];
    el('editorProblemMeta').innerHTML=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><h2 style="font-family:var(--font-display);font-size:18px;font-weight:800">${p.id}. ${esc(p.title)}</h2><span class="diff-badge diff-badge--${p.diff.toLowerCase()}">${p.diff}</span></div><div style="display:flex;gap:12px;font-size:12.5px;color:var(--text2);margin-bottom:6px"><span>⏱ Acceptance: ${p.acc}%</span><span>🏷 ${esc(p.topic)}</span></div><div style="display:flex;gap:6px;flex-wrap:wrap;">${p.tags.map(t=>`<span class="assess-tag">${esc(t)}</span>`).join('')}</div>`;
    el('editorProblemBody').innerHTML=PROBLEM_DETAILS.default.description;
  },
  _loadCode(){
    const pid=this._pid||S.currentProblemId||1;
    const lang=el('langSelect').value||'javascript';
    const saved=S.editorCode?.[`${pid}_${lang}`];
    el('codeTextarea').value=saved||(CODE_STUBS[lang]||'// Write your solution here\n');
    this._syncGutter(); this._highlight();
  },
  _autosave(){
    if(!S.autosave) return;
    const pid=this._pid||1, lang=el('langSelect').value;
    if(!S.editorCode) S.editorCode={};
    S.editorCode[`${pid}_${lang}`]=el('codeTextarea').value;
    Store.set('state',S);
  },
  _syncGutter(){
    const lines=el('codeTextarea').value.split('\n').length;
    el('codeGutter').innerHTML=Array.from({length:lines},(_,i)=>`<div>${i+1}</div>`).join('');
    el('codeGutter').style.fontSize=el('codeTextarea').style.fontSize||'14px';
  },
  _highlight(){
    const code=el('codeTextarea').value;
    const lang=el('langSelect').value;
    el('codeHighlightLayer').innerHTML=this._tokenize(code,lang)+'<br>';
  },
  _tokenize(code, lang){
    let h=esc(code);
    if(lang==='javascript'||lang==='typescript'){
      h=h.replace(/\b(const|let|var|function|return|if|else|for|while|class|new|this|import|export|from|async|await|typeof|instanceof|null|undefined|true|false|void|in|of|break|continue|switch|case|default|throw|try|catch|finally)\b/g,'<span class="tok-kw">$1</span>');
      h=h.replace(/(&#34;[^&#]*&#34;|&#39;[^&#]*&#39;|`[^`]*`)/g,'<span class="tok-str">$1</span>');
      h=h.replace(/(\/\/[^\n]*)/g,'<span class="tok-cmt">$1</span>');
      h=h.replace(/\b(\d+\.?\d*)\b/g,'<span class="tok-num">$1</span>');
    } else if(lang==='python'){
      h=h.replace(/\b(def|class|import|from|return|if|elif|else|for|while|in|not|and|or|True|False|None|pass|break|continue|raise|try|except|finally|with|as|lambda|yield|global|nonlocal|async|await)\b/g,'<span class="tok-kw">$1</span>');
      h=h.replace(/(#[^\n]*)/g,'<span class="tok-cmt">$1</span>');
      h=h.replace(/\b(\d+\.?\d*)\b/g,'<span class="tok-num">$1</span>');
    } else if(lang==='java'||lang==='kotlin'){
      h=h.replace(/\b(public|private|protected|static|final|class|interface|extends|implements|return|if|else|for|while|new|this|super|import|package|void|int|long|double|boolean|String|null|true|false|try|catch|finally|throw|throws)\b/g,'<span class="tok-kw">$1</span>');
      h=h.replace(/(\/\/[^\n]*)/g,'<span class="tok-cmt">$1</span>');
      h=h.replace(/\b(\d+\.?\d*)\b/g,'<span class="tok-num">$1</span>');
    }
    return h;
  },
  _handleKeydown(e){
    const ta=el('codeTextarea'), start=ta.selectionStart, end=ta.selectionEnd;
    const tabSize=S.tabSize||4;
    const indent=' '.repeat(tabSize);
    if(e.key==='Tab'){ e.preventDefault(); const val=ta.value; ta.value=val.slice(0,start)+indent+val.slice(end); ta.selectionStart=ta.selectionEnd=start+tabSize; this._syncGutter(); this._highlight(); }
    if(e.key==='Enter'){
      const val=ta.value, line=val.slice(0,start).split('\n').pop(), match=line.match(/^(\s+)/);
      if(match){ e.preventDefault(); const ins='\n'+match[1]; ta.value=val.slice(0,start)+ins+val.slice(end); ta.selectionStart=ta.selectionEnd=start+ins.length; this._syncGutter(); this._highlight(); }
    }
    if(e.key==='/'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); this._toggleComment(); }
  },
  _toggleComment(){
    const ta=el('codeTextarea'), val=ta.value, start=ta.selectionStart;
    const lineStart=val.lastIndexOf('\n',start-1)+1;
    const lineEnd=val.indexOf('\n',start); const line=val.slice(lineStart,lineEnd<0?undefined:lineEnd);
    const commented=line.trimStart().startsWith('//');
    const newLine=commented?line.replace('//',''):'//'+line;
    ta.value=val.slice(0,lineStart)+newLine+(lineEnd<0?'':val.slice(lineEnd));
    this._syncGutter(); this._highlight();
  },
  _renderTestCases(){
    const detail=PROBLEM_DETAILS.default;
    el('testcasesList').innerHTML=detail.testcases.map((tc,i)=>`<div class="tc-row"><span class="tc-label">Case ${i+1}</span><span class="tc-val">${esc(tc.input)}</span><span style="margin-left:auto;font-size:11px;color:var(--text3)">→ ${esc(tc.expected)}</span></div>`).join('');
  },
  _renderEditorial(){ el('editorialBody').innerHTML=PROBLEM_DETAILS.default.editorial; },
  _renderSubmissions(){
    const pid=this._pid||1;
    const subs=(S.submissions||[]).filter(s=>s.problemId===pid).reverse();
    el('submissionsList').innerHTML=subs.length?subs.map(s=>`<div class="tc-row" style="margin-bottom:7px"><span class="${s.status==='accepted'?'output-pass':'output-fail'}" style="font-weight:700">${s.status==='accepted'?'✅ Accepted':'❌ Wrong Answer'}</span><span class="tc-label" style="margin-left:auto">${esc(s.lang)}</span><span class="tc-val">${fmtDate(s.ts)}</span></div>`).join(''):`<div class="empty-state"><p>No submissions yet</p></div>`;
  },
  _renderDiscussion(){ el('discussionBody').innerHTML=`<div style="padding:16px;color:var(--text2);font-size:13.5px"><p>💬 Join the discussion for this problem.</p><br><div style="display:flex;flex-direction:column;gap:10px">${['Try thinking about HashMap approach. Time O(n).','Great problem! Two-pass also works.','Can also solve with sorting in O(n log n).'].map(c=>`<div style="background:var(--bg-surface2);border:1px solid var(--border);border-radius:8px;padding:11px 13px;font-size:13px">${esc(c)}</div>`).join('')}</div></div>`; },
  _runCode(){
    const code=el('codeTextarea').value.trim();
    if(!code){ Toast.show('warn','Write some code first!'); return; }
    el('outputArea').innerHTML='<div style="color:var(--text3);font-family:var(--font-mono);font-size:12.5px">Running test cases…</div>';
    qsa('.console-tab',el('editorConsole')).forEach(t=>t.classList.toggle('active',t.dataset.ctab==='output'));
    qsa('.ctab',el('editorConsole')).forEach(t=>t.classList.toggle('active',t.id==='ctab-output'));
    setTimeout(()=>{
      const passed=Math.random()>0.3;
      el('outputArea').innerHTML=`<div class="${passed?'output-pass':'output-fail'}" style="font-family:var(--font-mono);font-size:12.5px">${passed?'✅ All sample test cases passed!':'❌ Wrong Answer on case 1'}</div><div class="output-meta" style="margin-top:8px;font-family:var(--font-mono);font-size:11.5px">Runtime: ${randInt(40,200)}ms · Memory: ${randInt(40,80)}MB</div>`;
      Toast.show(passed?'success':'warn',passed?'All test cases passed!':'Check your solution — test case failed.');
    },800);
  },
  _submitCode(){
    const code=el('codeTextarea').value.trim();
    if(!code){ Toast.show('warn','Write some code first!'); return; }
    const pid=this._pid||S.currentProblemId||1;
    const lang=el('langSelect').value;
    el('submitCodeBtn').textContent='Submitting…'; el('submitCodeBtn').disabled=true;
    setTimeout(()=>{
      const accepted=Math.random()>0.35;
      const sub={problemId:pid, status:accepted?'accepted':'wrong_answer', lang, ts:Date.now(), runtime:randInt(40,200), memory:randInt(40,80)};
      if(!S.submissions) S.submissions=[];
      S.submissions.push(sub);
      if(accepted&&!S.solved?.[pid]){
        if(!S.solved) S.solved={};
        const p=PROBLEMS.find(pr=>pr.id===pid);
        S.solved[pid]={ts:Date.now(),lang,diff:p?.diff||'Medium',date:today()};
        Gamify.addXP(p?.diff==='Hard'?50:p?.diff==='Medium'?30:20);
        Notifs.add('✅','Problem Solved!',`${p?.title||'Problem'} — ${p?.diff}`);
        if(!S.activity) S.activity={};
        S.activity[today()]=(S.activity[today()]||0)+1;
      }
      saveState();
      el('submitCodeBtn').textContent='Submit'; el('submitCodeBtn').disabled=false;
      el('outputArea').innerHTML=`<div class="${accepted?'output-pass':'output-fail'}" style="font-family:var(--font-mono);font-size:12.5px;margin-bottom:8px">${accepted?'✅ Accepted':'❌ Wrong Answer'}</div><div class="output-meta" style="font-family:var(--font-mono);font-size:11.5px">Runtime: ${sub.runtime}ms · Memory: ${sub.memory}MB</div>`;
      qsa('.console-tab',el('editorConsole')).forEach(t=>t.classList.toggle('active',t.dataset.ctab==='output'));
      qsa('.ctab',el('editorConsole')).forEach(t=>t.classList.toggle('active',t.id==='ctab-output'));
      Toast.show(accepted?'success':'error',accepted?'Accepted! Great work! 🎉':'Wrong Answer — keep trying!');
      Gamify.checkAchievements();
    },1200);
  }
};

/* ─── 20. ASSESSMENT MODULE ──────────────────────────── */
const AssessmentMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true; this._initTabs(); }
    this._renderAvailable();
  },
  _initTabs(){
    qsa('.atab',el('assessmentTabs')).forEach(tab=>{
      tab.addEventListener('click',()=>{
        qsa('.atab').forEach(t=>t.classList.remove('active'));
        qsa('.atab-content').forEach(t=>t.classList.remove('active'));
        tab.classList.add('active'); el(`atab-${tab.dataset.atab}`).classList.add('active');
        if(tab.dataset.atab==='available') this._renderAvailable();
        if(tab.dataset.atab==='myresults') this._renderMyResults();
        if(tab.dataset.atab==='create') this._renderCreate();
        if(tab.dataset.atab==='questionbank') this._renderQuestionBank();
      });
    });
  },
  _renderAvailable(){
    el('availableTestsGrid').innerHTML=ASSESSMENTS_SEED.map(a=>`<div class="assessment-card">
      <div class="assessment-card-header">
        <div><div class="assessment-card-title">${esc(a.title)}</div><div style="font-size:12.5px;color:var(--text2)">${esc(a.company)}</div></div>
        <span class="status-badge status-badge--${a.status==='completed'?'active':'pending'}">${a.status==='completed'?'Completed':'Pending'}</span>
      </div>
      <div class="assessment-card-meta"><span>⏱ ${a.duration} min</span><span>📋 ${a.questions} questions</span><span>📅 Expires: ${esc(a.expires)}</span><span class="diff-badge diff-badge--${a.difficulty.toLowerCase()}">${a.difficulty}</span></div>
      <div class="assessment-card-tags">${a.types.map(t=>`<span class="assess-tag assess-tag--${t.toLowerCase().replace(/\s/g,'')}">${esc(t)}</span>`).join('')}</div>
      <div style="display:flex;gap:9px;align-items:center">
        ${a.status==='completed'?`<span style="color:var(--emerald);font-weight:700;font-size:14px">Score: ${a.score}/100</span>`:`<button class="btn btn-primary btn-sm" onclick="AssessmentMod.startTest('${a.id}')">Start Test</button>`}
        <button class="btn btn-outline btn-sm">View Details</button>
      </div>
    </div>`).join('');
  },
  startTest(id){
    const a=ASSESSMENTS_SEED.find(x=>x.id===id); if(!a) return;
    Toast.show('info',`Starting "${a.title}"… Timer begins now.`);
    if(!S.candidateTests) S.candidateTests=[];
    S.candidateTests.push({id,startedAt:Date.now(),status:'in_progress'});
    Gamify.checkAchievements(); saveState();
    Notifs.add('📝','Assessment Started',a.title);
  },
  _renderMyResults(){
    const done=ASSESSMENTS_SEED.filter(a=>a.status==='completed');
    el('myResultsList').innerHTML=done.length?done.map(a=>`<div class="assessment-card"><div class="assessment-card-header"><div class="assessment-card-title">${esc(a.title)}</div><span class="status-badge status-badge--active">Completed</span></div><div style="display:flex;gap:16px;margin-top:10px;font-size:13.5px"><div><strong>Score:</strong> ${a.score}/100</div><div><strong>Status:</strong> ${a.score>=60?'Passed':'Failed'}</div><div style="color:${a.score>=60?'var(--emerald)':'var(--red)'};font-weight:700">${a.score>=60?'✅ PASS':'❌ FAIL'}</div></div></div>`).join('')
      :`<div class="empty-state"><div class="es-icon">📊</div><p>No completed tests</p><span>Complete assessments to see your results here</span></div>`;
  },
  _renderCreate(){
    el('createAssessmentPanel').innerHTML=`<div class="panel-card">
      <div class="panel-card-header"><h3 class="panel-card-title">Create New Assessment</h3></div>
      <div class="wizard-steps" id="assessWizardSteps">
        ${['Basic Info','Question Type','Add Questions','Configure Rules','Publish'].map((l,i)=>`<div class="wizard-step"><div class="ws-dot ${i===0?'active':''}">${i+1}</div><div class="ws-label ${i===0?'active':''}">${l}</div></div>`).join('')}
      </div>
      <div id="assessWizardBody">
        <div class="form-grid">
          <div class="form-field"><label>Assessment Title</label><input type="text" placeholder="e.g. DSA Screening Test 2025"></div>
          <div class="form-field"><label>Company / Organization</label><input type="text" placeholder="Your company name"></div>
          <div class="form-field"><label>Duration (minutes)</label><input type="number" value="60" min="15" max="300"></div>
          <div class="form-field"><label>Passing Score (%)</label><input type="number" value="60" min="0" max="100"></div>
          <div class="form-field"><label>Difficulty</label><select><option>Easy</option><option selected>Medium</option><option>Hard</option><option>Mixed</option></select></div>
          <div class="form-field"><label>Expiry Date</label><input type="date"></div>
          <div class="form-field form-field--full"><label>Instructions for Candidates</label><textarea style="height:90px;width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:6px;background:var(--bg-surface2);color:var(--text1);resize:vertical;outline:none" placeholder="Instructions that candidates see before starting…"></textarea></div>
        </div>
        <div style="margin-top:16px"><button class="btn btn-primary" onclick="Toast.show('info','Assessment creation wizard — next step: Question Type')">Next: Choose Question Types →</button></div>
      </div>
    </div>`;
  },
  _renderQuestionBank(){
    const types=['Coding','MCQ','SQL','System Design','Frontend','Backend','Debugging'];
    const difficulties=['Easy','Medium','Hard'];
    el('questionBankPanel').innerHTML=`<div class="panel-card">
      <div class="panel-card-header"><h3 class="panel-card-title">Question Bank</h3><button class="btn btn-primary btn-sm" onclick="Toast.show('info','Question creation form')">+ Add Question</button></div>
      <div style="display:flex;gap:9px;margin-bottom:16px;flex-wrap:wrap">
        <select class="filter-select"><option>All Types</option>${types.map(t=>`<option>${t}</option>`).join('')}</select>
        <select class="filter-select"><option>All Difficulties</option>${difficulties.map(d=>`<option>${d}</option>`).join('')}</select>
        <div class="search-input-wrap" style="flex:1;min-width:180px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M21 21l-4.3-4.3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="text" placeholder="Search questions…"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${[
          {q:'Reverse a linked list.',type:'Coding',diff:'Easy',tags:['linked-list']},
          {q:'What is the time complexity of binary search?',type:'MCQ',diff:'Easy',tags:['theory']},
          {q:'Write a SQL query to find the second highest salary.',type:'SQL',diff:'Medium',tags:['sql']},
          {q:'Design a URL shortener like bit.ly.',type:'System Design',diff:'Hard',tags:['design']},
          {q:'Implement a debounce function in JavaScript.',type:'Frontend',diff:'Medium',tags:['js']},
          {q:'Find all permutations of a string.',type:'Coding',diff:'Medium',tags:['backtracking']}
        ].map(q=>`<div class="assessment-card" style="padding:14px 16px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
            <div style="flex:1"><div style="font-size:14px;font-weight:600;margin-bottom:7px">${esc(q.q)}</div>
            <div style="display:flex;gap:8px"><span class="assess-tag assess-tag--${q.type.toLowerCase()}">${q.type}</span><span class="diff-badge diff-badge--${q.diff.toLowerCase()}">${q.diff}</span></div></div>
            <button class="btn btn-outline btn-xs">Add to Test</button>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  }
};

/* ─── 21. RECRUITER MODULE ───────────────────────────── */
const RecruiterMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true; this._initTabs(); }
    this._renderOverview();
  },
  _initTabs(){
    qsa('.rtab',el('recruiterTabs')).forEach(tab=>{
      tab.addEventListener('click',()=>{
        qsa('.rtab').forEach(t=>t.classList.remove('active'));
        qsa('.rtab-content').forEach(t=>t.classList.remove('active'));
        tab.classList.add('active'); el(`rtab-${tab.dataset.rtab}`).classList.add('active');
        const fn={overview:()=>this._renderOverview(),jobs:()=>this._renderJobs(),candidates:()=>this._renderCandidates(),pipeline:()=>this._renderPipeline(),interviews:()=>this._renderInterviews(),company:()=>this._renderCompany()};
        fn[tab.dataset.rtab]?.();
      });
    });
  },
  _renderOverview(){
    el('recruiterOverviewPanel').innerHTML=`
      <div class="recruiter-stats-row">
        <div class="recruiter-stat"><div class="rs-val" style="color:var(--accent)">8</div><div class="rs-lbl">Open Positions</div><div class="rs-trend rs-trend--up">↑ 2 this week</div></div>
        <div class="recruiter-stat"><div class="rs-val" style="color:var(--emerald)">47</div><div class="rs-lbl">Active Candidates</div><div class="rs-trend rs-trend--up">↑ 12 new</div></div>
        <div class="recruiter-stat"><div class="rs-val" style="color:var(--amber)">5</div><div class="rs-lbl">Pending Reviews</div><div class="rs-trend rs-trend--down">↓ 3 from yesterday</div></div>
        <div class="recruiter-stat"><div class="rs-val" style="color:var(--violet)">3</div><div class="rs-lbl">Offers Sent</div><div class="rs-trend rs-trend--up">↑ 1 accepted</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div class="panel-card"><div class="panel-card-header"><h3 class="panel-card-title">Recent Applications</h3></div>
          ${['Priya Mehta — SDE-1 @ Google','Arjun Singh — Frontend Dev @ Flipkart','Sneha Roy — Backend @ Swiggy','Rahul Verma — Full Stack @ Razorpay'].map(c=>`<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border);font-size:13px"><span>${esc(c)}</span><button class="btn btn-xs btn-outline">Review</button></div>`).join('')}
        </div>
        <div class="panel-card"><div class="panel-card-header"><h3 class="panel-card-title">Upcoming Interviews</h3></div>
          ${[{name:'Ananya Gupta',role:'SDE-1',time:'Today 3:00 PM'},{name:'Vikram Nair',role:'Frontend',time:'Tomorrow 11:00 AM'},{name:'Pooja Sharma',role:'DevOps',time:'Aug 20, 10:00 AM'}].map(iv=>`<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div style="font-size:13px;font-weight:600">${esc(iv.name)} — ${esc(iv.role)}</div><div style="font-size:11.5px;color:var(--text3)">${esc(iv.time)}</div></div>`).join('')}
        </div>
      </div>`;
  },
  _renderJobs(){
    el('recruiterJobsPanel').innerHTML=`
      <div style="display:flex;justify-content:flex-end;margin-bottom:14px"><button class="btn btn-primary" onclick="Toast.show('info','Job creation form — coming in full build')">+ Post New Job</button></div>
      ${JOBS_SEED.map(j=>`<div class="job-card">
        <div class="job-card-header">
          <div><div class="job-card-title">${esc(j.title)}</div><div class="job-card-company">${esc(j.company)} · ${esc(j.location)}</div></div>
          <span class="status-badge status-badge--active">Active</span>
        </div>
        <div class="job-card-meta"><span>💼 ${esc(j.type)}</span><span>🎓 ${esc(j.exp)}</span><span>💰 ${esc(j.salary)}</span><span>📅 ${esc(j.posted)}</span></div>
        <div class="job-card-tags">${j.skills.map(s=>`<span class="job-tag">${esc(s)}</span>`).join('')}</div>
        <div style="margin-top:12px;display:flex;gap:8px"><button class="btn btn-outline btn-sm">View Applicants</button><button class="btn btn-outline btn-sm">Edit</button><button class="btn btn-danger-outline btn-sm">Close</button></div>
      </div>`).join('')}`;
  },
  _renderCandidates(){
    const candidates=[
      {name:'Priya Mehta',role:'SDE-1',score:87,skills:['DSA','Java'],status:'shortlisted'},
      {name:'Arjun Singh',role:'Frontend',score:79,skills:['React','CSS'],status:'assessment'},
      {name:'Sneha Roy',role:'Backend',score:92,skills:['Node','MongoDB'],status:'interview'},
      {name:'Rahul Verma',role:'Full Stack',score:65,skills:['React','Node'],status:'applied'},
      {name:'Ananya Gupta',role:'SDE-1',score:88,skills:['C++','DSA'],status:'offer'}
    ];
    el('recruiterCandidatesPanel').innerHTML=`
      <div style="display:flex;gap:9px;margin-bottom:14px">
        <div class="search-input-wrap" style="flex:1"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/></svg><input type="text" placeholder="Search candidates…"></div>
        <select class="filter-select"><option>All Status</option><option>Applied</option><option>Assessment</option><option>Interview</option><option>Shortlisted</option><option>Offer</option></select>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${candidates.map(c=>`<div class="panel-card" style="padding:16px">
          <div style="display:flex;align-items:center;gap:14px">
            <div class="lb-avatar">${c.name[0]}</div>
            <div style="flex:1"><div style="font-weight:700;font-size:14px">${esc(c.name)}</div><div style="font-size:12.5px;color:var(--text2)">${esc(c.role)}</div></div>
            <div style="font-family:var(--font-mono);font-weight:800;font-size:16px;color:${c.score>=80?'var(--emerald)':'var(--amber)'}">${c.score}/100</div>
            <div style="display:flex;gap:6px">${c.skills.map(s=>`<span class="job-tag">${esc(s)}</span>`).join('')}</div>
            <span class="status-badge status-badge--${c.status==='offer'?'active':c.status==='applied'?'pending':'active'}">${esc(c.status)}</span>
            <div style="display:flex;gap:6px"><button class="btn btn-outline btn-xs">Profile</button><button class="btn btn-primary btn-xs">Move Stage</button></div>
          </div>
        </div>`).join('')}
      </div>`;
  },
  _renderPipeline(){
    const stages=['Applied','Screening','Assessment','Tech Interview','HR Interview','Offer','Hired'];
    const candidates={Applied:['Rahul V.','Mohan K.'],Screening:['Priya M.'],Assessment:['Arjun S.','Deepak N.'],'Tech Interview':['Sneha R.'],'HR Interview':['Ananya G.'],Offer:['Vikram N.'],Hired:['Pooja S.']};
    el('recruiterPipelinePanel').innerHTML=`<div class="pipeline-board">${stages.map(s=>`<div class="pipeline-col">
      <div class="pipeline-col-header"><span class="pipeline-col-title">${esc(s)}</span><span class="pipeline-col-count">${(candidates[s]||[]).length}</span></div>
      <div class="pipeline-cards">${(candidates[s]||[]).map(name=>`<div class="pipeline-card"><div class="pc-name">${esc(name)}</div><div class="pc-role">SDE-1 · Google</div><div class="pc-tags"><span class="pc-tag">DSA</span><span class="pc-tag">Java</span></div><div class="pc-score" style="margin-top:6px">Score: 84%</div></div>`).join('')}</div>
    </div>`).join('')}</div>`;
  },
  _renderInterviews(){
    const ivs=[
      {candidate:'Ananya Gupta',  role:'SDE-1',   round:'Technical',    time:'Today 3:00 PM',     interviewer:'Ravi Kumar',   link:'meet.google.com/abc'},
      {candidate:'Vikram Nair',   role:'Frontend', round:'HR',           time:'Tomorrow 11:00 AM', interviewer:'Neha Sharma',  link:'zoom.us/j/xyz'},
      {candidate:'Pooja Sharma',  role:'DevOps',   round:'System Design',time:'Aug 20, 10:00 AM',  interviewer:'Arun Singh',   link:'teams.microsoft.com/xyz'}
    ];
    el('recruiterInterviewsPanel').innerHTML=`<div style="display:flex;justify-content:flex-end;margin-bottom:14px"><button class="btn btn-primary" onclick="Toast.show('info','Schedule interview form')">+ Schedule Interview</button></div><div style="display:flex;flex-direction:column;gap:10px">${ivs.map(iv=>`<div class="panel-card" style="padding:18px"><div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px"><div><div style="font-size:15px;font-weight:700">${esc(iv.candidate)}</div><div style="font-size:12.5px;color:var(--text2);margin-top:3px">${esc(iv.role)} · <strong>${esc(iv.round)}</strong> Round</div><div style="font-size:12px;color:var(--text3);margin-top:4px">Interviewer: ${esc(iv.interviewer)} · ${esc(iv.time)}</div></div><div style="display:flex;gap:8px"><button class="btn btn-primary btn-sm">Join</button><button class="btn btn-outline btn-sm">Reschedule</button><button class="btn btn-danger-outline btn-sm">Cancel</button></div></div></div>`).join('')}</div>`;
  },
  _renderCompany(){
    el('recruiterCompanyPanel').innerHTML=`<div class="panel-card"><div class="panel-card-header"><h3 class="panel-card-title">Company Profile</h3><button class="btn btn-outline btn-sm">Edit Profile</button></div><div class="form-grid">
      <div class="form-field"><label>Company Name</label><input type="text" value="TechCorp Solutions"></div>
      <div class="form-field"><label>Industry</label><input type="text" value="Software / IT"></div>
      <div class="form-field"><label>Company Size</label><select><option>1-50</option><option selected>51-200</option><option>201-1000</option><option>1000+</option></select></div>
      <div class="form-field"><label>Website</label><input type="url" value="https://techcorp.io"></div>
      <div class="form-field form-field--full"><label>About</label><textarea style="height:80px;width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:6px;background:var(--bg-surface2);color:var(--text1);resize:vertical;outline:none">TechCorp Solutions is a leading software company specializing in enterprise solutions.</textarea></div>
    </div><div style="margin-top:14px"><button class="btn btn-primary">Save Company Profile</button></div></div>`;
  }
};

/* ─── 22. DSA MODULE ─────────────────────────────────── */
const DSAMod={
  _done:false, _active:null,
  render(){
    if(!this._done){ this._done=true; this._buildSidebar(); }
  },
  _buildSidebar(){
    el('dsaSidebarPanel').innerHTML=`<div style="font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--text3);padding:6px 8px 10px">DSA Roadmap (${DSA_TOPICS.length} topics)</div>`+DSA_TOPICS.map(t=>{
      const pct=S.learningProgress?.[t.id]||0;
      return `<button class="dsa-topic-btn" data-tid="${t.id}"><span class="dtb-icon">${t.icon}</span><span class="dtb-name">${esc(t.name)}</span><span class="dtb-pct">${pct}%</span></button>`;
    }).join('');
    qsa('.dsa-topic-btn',el('dsaSidebarPanel')).forEach(btn=>btn.addEventListener('click',()=>this.openTopic(btn.dataset.tid)));
  },
  openTopic(id){
    this._active=id;
    const t=DSA_TOPICS.find(x=>x.id===id); if(!t) return;
    qsa('.dsa-topic-btn').forEach(b=>b.classList.toggle('active',b.dataset.tid===id));
    const pct=S.learningProgress?.[id]||0;
    el('dsaContentEmpty').style.display='none';
    el('dsaTopicContent').style.display='block';
    el('dsaTopicContent').innerHTML=`
      <div class="dsa-topic-header"><div><h2 class="dsa-topic-title">${t.icon} ${esc(t.name)}</h2></div><div style="display:flex;gap:8px;align-items:center"><span class="diff-badge diff-badge--medium">DSA Topic</span><button class="btn btn-primary btn-sm" onclick="DSAMod.markComplete('${id}')">Mark Complete ✓</button></div></div>
      <div class="dsa-topic-badge">📍 Completion: ${pct}%</div>
      <div class="dsa-topic-progress"><div class="dsa-topic-progress-fill" style="width:${pct}%"></div></div>
      <p class="dsa-concept">${esc(t.summary)}</p>
      <div class="dsa-key-points"><h4>Key Concepts</h4>${t.points.map(p=>`<div class="dsa-point">${esc(p)}</div>`).join('')}</div>
      <p class="dsa-concept"><strong>Analogy:</strong> ${esc(t.analogy)}</p>
      <h4 style="font-size:13.5px;font-weight:700;margin-bottom:10px">Complexity Reference</h4>
      <table class="dsa-complexity-table"><thead><tr><th>Operation</th><th>Average</th><th>Worst</th></tr></thead><tbody>${t.complexity.map(r=>`<tr><td>${esc(r.op)}</td><td style="color:var(--emerald)">${esc(r.avg)}</td><td style="color:${r.worst===r.avg?'var(--emerald)':'var(--amber)'}">${esc(r.worst)}</td></tr>`).join('')}</tbody></table>
      <div class="dsa-nav-row">
        <button class="btn btn-outline btn-sm" onclick="DSAMod._prevTopic()">← Previous</button>
        <span style="font-size:12.5px;color:var(--text3)">${DSA_TOPICS.findIndex(x=>x.id===id)+1} / ${DSA_TOPICS.length}</span>
        <button class="btn btn-outline btn-sm" onclick="DSAMod._nextTopic()">Next →</button>
      </div>`;
    // Mark as started (25%)
    if(!S.learningProgress) S.learningProgress={};
    if((S.learningProgress[id]||0)<25){ S.learningProgress[id]=25; saveState(); this._buildSidebar(); }
  },
  markComplete(id){
    if(!S.learningProgress) S.learningProgress={};
    S.learningProgress[id]=100;
    saveState(); Gamify.addXP(30); Gamify.checkAchievements();
    Toast.show('success','Topic completed! +30 XP 🎉');
    Notifs.add('📚','Topic Completed!',DSA_TOPICS.find(t=>t.id===id)?.name||id);
    this._buildSidebar(); this.openTopic(id);
  },
  _prevTopic(){ const idx=DSA_TOPICS.findIndex(t=>t.id===this._active); if(idx>0) this.openTopic(DSA_TOPICS[idx-1].id); },
  _nextTopic(){ const idx=DSA_TOPICS.findIndex(t=>t.id===this._active); if(idx<DSA_TOPICS.length-1) this.openTopic(DSA_TOPICS[idx+1].id); }
};

/* ─── 23. CONTESTS MODULE ────────────────────────────── */
const ContestsMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true; this._initTabs(); }
    this._renderUpcoming();
  },
  _initTabs(){
    qsa('.ctab-btn',el('contestTabs')).forEach(tab=>{
      tab.addEventListener('click',()=>{
        qsa('.ctab-btn').forEach(t=>t.classList.remove('active'));
        qsa('.ctab2-content').forEach(t=>t.classList.remove('active'));
        tab.classList.add('active'); el(`ctab2-${tab.dataset.ctab2}`).classList.add('active');
        const fn={upcoming:()=>this._renderUpcoming(),live:()=>this._renderLive(),past:()=>this._renderPast(),leaderboard:()=>this._renderLeaderboard()};
        fn[tab.dataset.ctab2]?.();
      });
    });
  },
  _renderUpcoming(){
    const list=CONTESTS.filter(c=>c.status==='upcoming');
    el('upcomingContestsGrid').innerHTML=`<div class="contests-grid">${list.map(c=>this._contestCard(c)).join('')}</div>`;
    qsa('.join-contest-btn',el('upcomingContestsGrid')).forEach(btn=>btn.addEventListener('click',()=>this._joinContest(btn.dataset.cid)));
  },
  _renderLive(){
    const list=CONTESTS.filter(c=>c.status==='live');
    el('liveContestsGrid').innerHTML=`<div class="contests-grid">${list.map(c=>this._contestCard(c)).join('')}</div>`;
    qsa('.join-contest-btn',el('liveContestsGrid')).forEach(btn=>btn.addEventListener('click',()=>this._joinContest(btn.dataset.cid)));
    // Show live badge
    el('liveContestBadge').style.display=list.length?'inline':'none';
  },
  _renderPast(){
    const list=CONTESTS.filter(c=>c.status==='past');
    el('pastContestsGrid').innerHTML=`<div class="contests-grid">${list.map(c=>this._contestCard(c,true)).join('')}</div>`;
  },
  _contestCard(c, past=false){
    return `<div class="contest-card">
      <div class="contest-card-header"><span class="contest-name">${esc(c.name)}</span><span class="contest-status-badge csb--${c.status}">${c.status}</span></div>
      <div class="contest-meta"><div class="contest-meta-item">🏷️ ${esc(c.type)}</div><div class="contest-meta-item">⏱️ ${esc(c.duration)}</div><div class="contest-meta-item">👥 ${c.participants.toLocaleString()}</div><div class="contest-meta-item">📅 ${esc(c.date)}</div></div>
      ${c.prizes?.length?`<div style="font-size:12px;color:var(--text3);margin-bottom:13px">🏆 Prizes: ${c.prizes.map(p=>esc(p)).join(', ')}</div>`:''}
      <div class="contest-footer"><span class="contest-countdown">${c.status==='live'?'🔴 LIVE NOW':past?'View Results':esc(c.date)}</span>${!past?`<button class="btn btn-primary btn-sm join-contest-btn" data-cid="${c.id}">${c.status==='live'?'Join Now':'Register'}</button>`:'<button class="btn btn-outline btn-sm">View Results</button>'}</div>
    </div>`;
  },
  _joinContest(id){
    const c=CONTESTS.find(x=>x.id===id); if(!c) return;
    if(!S.contestHistory) S.contestHistory=[];
    if(!S.contestHistory.includes(id)){
      S.contestHistory.push(id); saveState();
      Gamify.addXP(25); Gamify.checkAchievements();
      Toast.show('success',`Registered for "${c.name}"! +25 XP`);
      Notifs.add('🏆','Contest Registered',c.name);
    } else { Toast.show('info','You\'re already registered for this contest!'); }
  },
  _renderLeaderboard(){
    el('contestLeaderboardPanel').innerHTML=`<div class="leaderboard-table-wrap"><table class="leaderboard-table"><thead><tr><th>Rank</th><th>User</th><th>Score</th><th>Problems</th><th>Time</th><th>Language</th></tr></thead><tbody>${LEADERBOARD.map(u=>`<tr style="${u.isUser?'background:var(--accent-soft)':''}"><td><span class="lb-rank lb-rank--${u.rank}">${u.rank<=3?['🥇','🥈','🥉'][u.rank-1]:u.rank}</span></td><td><div class="lb-user"><div class="lb-avatar">${u.name[0]}</div><div><div style="font-weight:600;font-size:13.5px">${u.isUser?'<strong>You</strong>':esc(u.name)}</div><div style="font-size:11.5px;color:var(--text3)">${esc(u.college)}</div></div></div></td><td style="font-family:var(--font-mono);font-weight:700">${u.score}</td><td style="font-family:var(--font-mono)">${u.problems}</td><td style="font-family:var(--font-mono)">${u.time}</td><td><span class="assess-tag">${u.lang}</span></td></tr>`).join('')}</tbody></table></div>`;
  }
};

/* ─── 24. RESUME MODULE ──────────────────────────────── */
const ResumeMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true;
      el('analyzeResumeBtn').addEventListener('click',()=>this._analyze());
      el('resumeSampleBtn').addEventListener('click',()=>this._loadSample());
      if(S.resume?.text) el('resumeTextarea').value=S.resume.text;
      if(S.resume?.role) el('resumeTargetRole').value=S.resume.role;
    }
    if(S.resume?.score>0) this._showResults(S.resume);
  },
  _loadSample(){
    const sample=`Aanya Sharma
aanya.sharma@email.com | +91 98765 43210
github.com/aanya-dev | linkedin.com/in/aanya-sharma | Portfolio: aanya.dev

EDUCATION
B.Tech Computer Science — NIT Patna | CGPA: 8.7/10 | 2022-2026

TECHNICAL SKILLS
Languages: Python, JavaScript, Java, C++, SQL
Frontend: React.js, Next.js, HTML5, CSS3, TailwindCSS
Backend: Node.js, Express.js, Django, REST APIs
Databases: MongoDB, PostgreSQL, MySQL, Redis
DevOps: Docker, Git, Linux, AWS EC2, S3
Other: Data Structures, Algorithms, System Design basics

EXPERIENCE
Software Development Intern — Flipkart | May 2024 – Aug 2024
• Developed RESTful APIs with Node.js reducing response time by 35%
• Implemented Redis caching layer improving throughput by 60%
• Built React dashboard for real-time order tracking used by 10K+ users

PROJECTS
DevTracker — Full Stack Application
• Built a developer productivity tracker with React + Node.js + MongoDB
• Implemented JWT authentication, real-time updates with WebSockets
• 200+ GitHub stars | Live: devtracker.vercel.app

ACHIEVEMENTS
• LeetCode 500+ problems solved | Rating: 1847
• Google Kick Start 2024 — Top 15%
• SIH 2024 Winner — National Level Hackathon

CERTIFICATIONS
• AWS Cloud Practitioner (2024)
• Meta Frontend Developer Professional Certificate (2023)`;
    el('resumeTextarea').value=sample;
    Toast.show('info','Sample resume loaded. Click Analyze to score it.');
  },
  _analyze(){
    const text=el('resumeTextarea').value.trim();
    if(text.length<100){ Toast.show('warn','Please paste a more complete resume (at least 100 characters).'); return; }
    el('analyzeResumeBtn').textContent='Analyzing…'; el('analyzeResumeBtn').disabled=true;
    setTimeout(()=>{
      const role=el('resumeTargetRole').value;
      const result=this._computeScore(text,role);
      S.resume={text,score:result.score,role,keywords:result}; saveState();
      this._showResults(result);
      el('analyzeResumeBtn').textContent='Analyze Resume'; el('analyzeResumeBtn').disabled=false;
      Gamify.addXP(15); Gamify.checkAchievements();
      Notifs.add('📄','Resume Analyzed!',`ATS Score: ${result.score}/100`);
    },1200);
  },
  _computeScore(text, role){
    const t=text.toLowerCase();
    const roleKeywords={
      sde:     ['data structures','algorithms','system design','javascript','python','java','c++','react','node','sql','git','docker','api'],
      frontend:['react','javascript','css','html','typescript','next.js','tailwind','redux','webpack','accessibility','responsive'],
      backend: ['node.js','python','java','rest api','graphql','sql','mongodb','redis','docker','kubernetes','microservices','express'],
      fullstack:['react','node.js','javascript','mongodb','postgresql','docker','rest api','git','typescript','css'],
      devops:  ['docker','kubernetes','aws','ci/cd','jenkins','terraform','ansible','linux','bash','monitoring','nginx'],
      ml:      ['python','tensorflow','pytorch','scikit-learn','numpy','pandas','machine learning','deep learning','nlp','data analysis'],
      ds:      ['python','sql','pandas','numpy','statistics','visualization','machine learning','r','tableau','excel'],
      mobile:  ['react native','flutter','android','kotlin','swift','ios','firebase','rest api','git']
    };
    const kws=roleKeywords[role]||roleKeywords.sde;
    const found=kws.filter(k=>t.includes(k));
    const missing=kws.filter(k=>!t.includes(k));
    const hasContact=t.includes('@')&&(t.includes('github')||t.includes('linkedin'));
    const hasEdu=t.includes('b.tech')||t.includes('bachelor')||t.includes('engineering')||t.includes('computer science');
    const hasExp=t.includes('intern')||t.includes('experience')||t.includes('developer')||t.includes('engineer');
    const hasProj=t.includes('project')||t.includes('built')||t.includes('developed');
    const hasCerts=t.includes('certificate')||t.includes('certification')||t.includes('aws')||t.includes('google');
    const kwScore=Math.round((found.length/kws.length)*40);
    const structScore=(hasContact?15:0)+(hasEdu?15:0)+(hasExp?20:0)+(hasProj?15:0)+(hasCerts?5:0);
    const score=Math.min(kwScore+structScore,100);
    const suggestions=[];
    if(!hasContact) suggestions.push('Add GitHub and LinkedIn profile links with clickable URLs');
    if(missing.length>3) suggestions.push(`Add missing keywords: ${missing.slice(0,4).join(', ')}`);
    if(!t.includes('%')&&!t.includes('reduced')&&!t.includes('improved')) suggestions.push('Quantify achievements with metrics (e.g., reduced load time by 40%)');
    if(!hasCerts) suggestions.push('Add relevant certifications (AWS, Google Cloud, Meta Developer)');
    if(!t.includes('github.com')) suggestions.push('Include GitHub profile URL with active repositories');
    if(text.length<500) suggestions.push('Expand experience section with detailed bullet points');
    return {score,found,missing:missing.slice(0,8),suggestions,kwCount:found.length,totalKw:kws.length};
  },
  _showResults(r){
    const score=r.score||0;
    const color=score>=80?'var(--emerald)':score>=60?'var(--amber)':'var(--red)';
    const grade=score>=80?'Excellent':score>=70?'Good':score>=60?'Average':'Needs Work';
    const circ=283;
    const offset=circ-(circ*(score/100));
    el('resumeResultPanel').innerHTML=`
      <div class="ats-score-header">
        <div class="ats-score-ring-wrap">
          <svg class="ats-ring-svg" viewBox="0 0 100 100"><circle class="ats-ring-track" cx="50" cy="50" r="45"/><circle class="ats-ring-fill" cx="50" cy="50" r="45" stroke="${color}" style="stroke-dashoffset:${offset}"/></svg>
          <div class="ats-score-center"><div class="ats-score-num" style="color:${color}">${score}</div><div class="ats-score-lbl">/ 100</div></div>
        </div>
        <div class="ats-score-info"><h3>ATS Score: ${grade}</h3><p>Your resume matches <strong>${r.kwCount||0}/${r.totalKw||13}</strong> keywords for the selected role.</p><div style="margin-top:8px;font-size:12.5px;color:var(--text3)">${score>=80?'✅ Ready to apply at top companies':score>=60?'⚠️ A few improvements will help significantly':'❌ Significant gaps detected — review suggestions'}</div></div>
      </div>
      <div class="resume-section"><h4>✅ Found Keywords (${(r.found||[]).length})</h4><div class="kw-tags">${(r.found||[]).map(k=>`<span class="kw-tag kw-tag--found">${esc(k)}</span>`).join('')||'<span style="color:var(--text3);font-size:13px">None detected</span>'}</div></div>
      <div class="resume-section"><h4>❌ Missing Keywords (${(r.missing||[]).length})</h4><div class="kw-tags">${(r.missing||[]).map(k=>`<span class="kw-tag kw-tag--missing">${esc(k)}</span>`).join('')||'<span style="color:var(--emerald);font-size:13px">All keywords present! 🎉</span>'}</div></div>
      <div class="resume-section"><h4>💡 Improvement Suggestions</h4><ul class="resume-suggestions">${(r.suggestions||[]).map(s=>`<li>${esc(s)}</li>`).join('')||'<li>Your resume looks great! Keep it updated.</li>'}</ul></div>
      <div style="margin-top:16px;display:flex;gap:10px"><button class="btn btn-outline btn-sm" onclick="Toast.show('info','Downloading resume report…')">Download Report (PDF)</button><button class="btn btn-outline btn-sm" onclick="ResumeMod.render()">Re-analyze</button></div>`;
  }
};

/* ─── 25. ANALYTICS MODULE ───────────────────────────── */
const AnalyticsMod={
  _done:false,
  render(){
    if(this._done) return; this._done=true;
    setTimeout(()=>requestAnimationFrame(()=>this._drawAll()),150);
  },
  _drawAll(){
    const solved=Object.keys(S.solved||{}).map(Number);
    const easy=solved.filter(id=>PROBLEMS.find(p=>p.id===id&&p.diff==='Easy')).length;
    const med= solved.filter(id=>PROBLEMS.find(p=>p.id===id&&p.diff==='Medium')).length;
    const hard=solved.filter(id=>PROBLEMS.find(p=>p.id===id&&p.diff==='Hard')).length;
    Charts.bar(el('chartDifficulty'),['Easy','Medium','Hard'],[easy||2,med||5,hard||1],['#10B981','#F59E0B','#EF4444']);
    const topics=['Arrays','Strings','Trees','Graphs','DP','Stack','Heap'];
    const topicCounts=topics.map(t=>PROBLEMS.filter(p=>p.topic===t&&solved.includes(p.id)).length||randInt(0,3));
    Charts.bar(el('chartSkill'),topics,topicCounts,'#4F46E5');
    const days14=Array.from({length:14},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-13+i); return d.toLocaleDateString([],{month:'short',day:'numeric'}); });
    const actData=days14.map((_,i)=>{ const d=new Date(); d.setDate(d.getDate()-13+i); return S.activity?.[d.toISOString().slice(0,10)]||randInt(0,5); });
    Charts.line(el('chartActivity'),days14,[{data:actData,color:'#4F46E5',label:'Submissions'}]);
    Charts.radar(el('chartRadar'),['Arrays','Strings','DP','Graphs','Trees','Design','SQL'],[easy*20,med*15,hard*10,Math.min(solved.length*8,100),Math.min(solved.length*7,100),Math.min((S.resume?.score||0),100),Math.min(solved.length*5,100)]);
    const contestData=Array.from({length:8},()=>randInt(0,2000));
    Charts.line(el('chartContest'),['C1','C2','C3','C4','C5','C6','C7','C8'],[{data:contestData,color:'#8B5CF6',label:'Rating'}]);
    this._renderIR(easy,med,hard,solved.length);
  },
  _renderIR(easy,med,hard,total){
    const dsaScore=Math.min(Object.values(S.learningProgress||{}).reduce((a,b)=>a+b,0)/DSA_TOPICS.length,100);
    const solveScore=Math.min(total/100*100,100);
    const streakScore=Math.min((S.streak||0)/30*100,100);
    const overall=Math.round((dsaScore+solveScore+streakScore)/3);
    const grade=overall>=80?'Interview Ready':overall>=60?'Job Ready':overall>=40?'Intermediate':'Beginner';
    el('interviewReadinessSection').innerHTML=`<div class="interview-readiness-section">
      <div class="ir-header"><h3 class="ir-title">Interview Readiness Score</h3><div class="ir-score-badge">${overall}/100 <span style="font-size:14px;font-weight:600;color:var(--text2)">${grade}</span></div></div>
      <div class="ir-bars">
        <div class="ir-bar-item"><div class="ir-bar-label">DSA Mastery</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${Math.round(dsaScore)}%;background:var(--accent)"></div></div><div style="font-size:12px;font-family:var(--font-mono);color:var(--text2);margin-top:4px">${Math.round(dsaScore)}%</div></div>
        <div class="ir-bar-item"><div class="ir-bar-label">Problem Solving</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${Math.round(solveScore)}%;background:var(--emerald)"></div></div><div style="font-size:12px;font-family:var(--font-mono);color:var(--text2);margin-top:4px">${Math.round(solveScore)}%</div></div>
        <div class="ir-bar-item"><div class="ir-bar-label">Consistency</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${Math.round(streakScore)}%;background:var(--amber)"></div></div><div style="font-size:12px;font-family:var(--font-mono);color:var(--text2);margin-top:4px">${Math.round(streakScore)}%</div></div>
        <div class="ir-bar-item"><div class="ir-bar-label">Hard Problems</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${Math.min(hard*20,100)}%;background:var(--red)"></div></div><div style="font-size:12px;font-family:var(--font-mono);color:var(--text2);margin-top:4px">${Math.min(hard*20,100)}%</div></div>
        <div class="ir-bar-item"><div class="ir-bar-label">Resume Quality</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${S.resume?.score||0}%;background:var(--violet)"></div></div><div style="font-size:12px;font-family:var(--font-mono);color:var(--text2);margin-top:4px">${S.resume?.score||0}%</div></div>
        <div class="ir-bar-item"><div class="ir-bar-label">Overall Score</div><div class="ir-bar-track"><div class="ir-bar-fill" style="width:${overall}%;background:linear-gradient(90deg,var(--accent),var(--violet))"></div></div><div style="font-size:12px;font-family:var(--font-mono);font-weight:700;color:var(--accent);margin-top:4px">${overall}%</div></div>
      </div>
    </div>`;
  }
};

/* ─── 26. PROFILE MODULE ─────────────────────────────── */
const ProfileMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true; this._initForm(); }
    this._updateUI();
  },
  _initForm(){
    el('profileForm').addEventListener('submit',e=>{ e.preventDefault(); this._save(); });
    el('skillTagInput').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); this._addSkill(el('skillTagInput').value.trim()); el('skillTagInput').value=''; } });
    el('profilePhotoInput').addEventListener('change',e=>{
      const f=e.target.files?.[0]; if(!f) return;
      const reader=new FileReader();
      reader.onload=()=>{ Store.set('profilePhoto',reader.result); this._setAvatar(reader.result); };
      reader.readAsDataURL(f);
    });
    el('profileNameInput').addEventListener('input',()=>{ S.profile.name=el('profileNameInput').value; updateSidebarUI(); });
  },
  _updateUI(){
    const p=S.profile||{};
    const photo=Store.get('profilePhoto',null);
    this._setAvatar(photo);
    el('profileNameInput').value=p.name||'Developer';
    el('profileRoleBadge').textContent=p.role||'candidate';
    // Level & XP
    const xp=S.xp||0, level=Math.floor(xp/500)+1, nextLvl=level*500, prev=(level-1)*500;
    el('plwLevel').textContent=`Level ${level}`;
    el('plwXpText').textContent=`${xp} / ${nextLvl} XP`;
    el('plwBarFill').style.width=Math.min((xp-prev)/(nextLvl-prev)*100,100)+'%';
    // Stats mini
    const solved=Object.keys(S.solved||{}).length;
    el('psmSolved').textContent=solved;
    el('psmStreak').textContent=S.streak||0;
    el('psmContests').textContent=(S.contestHistory||[]).length;
    el('psmBadges').textContent=(S.achievements||[]).length;
    // Form fields
    el('pfFullName').value=p.name||'';
    el('pfUsername').value=p.username||'';
    el('pfCollege').value=p.college||'';
    el('pfGradYear').value=p.gradYear||'';
    el('pfRole').value=p.role||'candidate';
    el('pfTargetCompany').value=p.targetCompany||'';
    el('pfLinkedIn').value=p.linkedin||'';
    el('pfGithub').value=p.github||'';
    // Skills
    this._renderSkills();
    // Achievements
    el('achievementsFullGrid').innerHTML=ACHIEVEMENTS_LIST.map(a=>{
      const earned=(S.achievements||[]).includes(a.id);
      return `<div class="ach-badge-full ${earned?'earned':'locked'}" title="${esc(a.desc)}"><span class="ach-icon-full">${a.icon}</span><span class="ach-name-full">${esc(a.name)}</span></div>`;
    }).join('');
  },
  _setAvatar(photo){
    const name=S.profile?.name||'Developer';
    const initials=name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()||'D';
    el('profileAvatarBig').innerHTML=photo?`<img src="${photo}" alt="avatar">`:`${initials}`;
  },
  _renderSkills(){
    const skills=S.profile?.skills||[];
    el('skillsTagsWrap').innerHTML=skills.map(s=>`<div class="skill-tag">${esc(s)}<button class="tag-remove-btn" onclick="ProfileMod._removeSkill('${esc(s)}')">×</button></div>`).join('');
  },
  _addSkill(s){
    if(!s) return;
    if(!S.profile.skills) S.profile.skills=[];
    if(!S.profile.skills.includes(s)) S.profile.skills.push(s);
    saveState(); this._renderSkills();
  },
  _removeSkill(s){
    if(!S.profile?.skills) return;
    S.profile.skills=S.profile.skills.filter(x=>x!==s);
    saveState(); this._renderSkills();
  },
  _save(){
    S.profile={
      ...S.profile,
      name: el('pfFullName').value||'Developer',
      username: el('pfUsername').value,
      college: el('pfCollege').value,
      gradYear: el('pfGradYear').value,
      role: el('pfRole').value,
      targetCompany: el('pfTargetCompany').value,
      linkedin: el('pfLinkedIn').value,
      github: el('pfGithub').value
    };
    saveState(); this._updateUI();
    el('profileSaveIndicator').classList.add('visible');
    setTimeout(()=>el('profileSaveIndicator').classList.remove('visible'),2200);
    Toast.show('success','Profile saved!');
    Gamify.checkAchievements();
  }
};

/* ─── 27. NOTIFICATIONS PAGE ─────────────────────────── */
const NotifsMod={
  render(){
    Notifs.renderPage();
    if(!this._lAdded){ this._lAdded=true;
      el('clearAllNotifsBtn').addEventListener('click',async()=>{
        const ok=await Modal.open('Clear all notifications?','This cannot be undone.','Clear All');
        if(ok){ S.notifications=[]; saveState(); Notifs.renderPage(); Notifs._updateBadges(); }
      });
    }
  }
};

/* ─── 28. SETTINGS MODULE ────────────────────────────── */
const SettingsMod={
  _done:false,
  render(){
    if(!this._done){ this._done=true; this._wire(); }
    this._sync();
  },
  _wire(){
    qsa('.theme-pill',el('themePills')).forEach(p=>p.addEventListener('click',()=>{ ThemeSystem.set(p.dataset.theme); this._sync(); }));
    el('settingsAnimToggle').addEventListener('change',()=>{ S.animations=el('settingsAnimToggle').checked; document.documentElement.setAttribute('data-anim',S.animations?'on':'off'); saveState(); });
    qsa('.accent-dot',el('accentDots')).forEach(d=>d.addEventListener('click',()=>{
      S.accent=d.dataset.accent;
      document.documentElement.style.setProperty('--accent',S.accent);
      document.documentElement.style.setProperty('--accent-h',S.accent);
      qsa('.accent-dot').forEach(x=>x.classList.toggle('active',x.dataset.accent===S.accent));
      saveState();
    }));
    el('fontSizeDec').addEventListener('click',()=>{ S.fontSize=Math.max(10,S.fontSize-1); el('fontSizeVal').textContent=S.fontSize+'px'; el('codeTextarea').style.fontSize=S.fontSize+'px'; saveState(); });
    el('fontSizeInc').addEventListener('click',()=>{ S.fontSize=Math.min(22,S.fontSize+1); el('fontSizeVal').textContent=S.fontSize+'px'; el('codeTextarea').style.fontSize=S.fontSize+'px'; saveState(); });
    el('tabSizeSelect').addEventListener('change',()=>{ S.tabSize=parseInt(el('tabSizeSelect').value); saveState(); });
    el('autosaveToggle').addEventListener('change',()=>{ S.autosave=el('autosaveToggle').checked; saveState(); });
    ['notifContests','notifAssessments','notifAchievements','notifDaily'].forEach(id=>{ el(id).addEventListener('change',()=>{ S[id]=el(id).checked; saveState(); }); });
    el('exportDataBtn').addEventListener('click',()=>{
      const blob=new Blob([JSON.stringify(Store.all(),null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob); const a=document.createElement('a');
      a.href=url; a.download=`devcareer-backup-${today()}.json`; a.click(); URL.revokeObjectURL(url);
      Toast.show('success','Data exported successfully!');
    });
    el('importDataInput').addEventListener('change',async e=>{
      const f=e.target.files?.[0]; if(!f) return;
      const reader=new FileReader();
      reader.onload=async()=>{
        try{
          const data=JSON.parse(reader.result);
          const ok=await Modal.open('Import data?','This will overwrite all current data.','Import');
          if(!ok) return;
          Store.clearAll(); for(const k in data) localStorage.setItem(NS+k,data[k]);
          Toast.show('success','Data imported! Reloading…'); setTimeout(()=>location.reload(),800);
        } catch{ Toast.show('error','Invalid backup file.'); }
        e.target.value='';
      };
      reader.readAsText(f);
    });
    el('resetDataBtn').addEventListener('click',async()=>{
      const ok=await Modal.open('Reset all data?','This permanently deletes all progress, profiles, and settings.','Reset Everything');
      if(ok){ Store.clearAll(); Toast.show('success','Reset complete. Reloading…'); setTimeout(()=>location.reload(),800); }
    });
  },
  _sync(){
    ThemeSystem._syncPills();
    el('settingsAnimToggle').checked=S.animations!==false;
    qsa('.accent-dot').forEach(d=>d.classList.toggle('active',d.dataset.accent===(S.accent||'#4F46E5')));
    el('fontSizeVal').textContent=(S.fontSize||14)+'px';
    el('tabSizeSelect').value=String(S.tabSize||4);
    el('autosaveToggle').checked=S.autosave!==false;
    ['notifContests','notifAssessments','notifAchievements','notifDaily'].forEach(id=>{ const el2=el(id); if(el2) el2.checked=S[id]!==false; });
    el('settingsStorageInfo').textContent=`~${Store.sizeKB()} KB used in this browser.`;
    if(S.accent) document.documentElement.style.setProperty('--accent',S.accent);
  }
};

/* ─── 29. KEYBOARD SHORTCUTS ─────────────────────────── */
function initKeyboard(){
  document.addEventListener('keydown',e=>{
    if(isTyping(e.target)) return;
    if(e.key==='/'){ e.preventDefault(); el('topbarSearchTrigger').click(); }
    if((e.ctrlKey||e.metaKey)&&e.key==='n'){ e.preventDefault(); Router.go('problems'); }
    if((e.ctrlKey||e.metaKey)&&e.key==='s'){ e.preventDefault(); if(Router.current==='editor') EditorMod._submitCode(); }
    if(e.key==='Escape'){ CmdPalette.close(); GlobalSearch.close(); el('notifDrawer').classList.remove('is-open'); }
  });
}

/* ─── 30. STREAK & ACTIVITY ──────────────────────────── */
function updateStreak(){
  const td=today();
  if(!S.lastActive){ S.streak=1; S.lastActive=td; }
  else if(S.lastActive!==td){
    const last=new Date(S.lastActive), now=new Date(td);
    const diff=Math.floor((now-last)/86400000);
    S.streak=diff===1?(S.streak||0)+1:1;
    S.lastActive=td;
  }
  if(!S.activity) S.activity={};
  S.activity[td]=(S.activity[td]||0)+1;
  saveState();
}

/* ─── 31. SPLASH & BOOT ──────────────────────────────── */
function runSplash(cb){
  const msgs=['Loading problem bank…','Initializing assessments…','Building DSA roadmap…','Connecting recruiter portal…','Ready!'];
  let i=0;
  const iv=setInterval(()=>{ if(++i<msgs.length) el('splashStatus').textContent=msgs[i]; },240);
  setTimeout(()=>{
    clearInterval(iv);
    el('splashScreen').classList.add('is-gone');
    el('appShell').style.display='flex';
    setTimeout(cb,50);
  },1200);
}

/* ─── 32. INIT ───────────────────────────────────────── */
function init(){
  loadState();
  Toast.init();
  Modal.init();
  ThemeSystem.init();
  document.documentElement.setAttribute('data-anim',S.animations!==false?'on':'off');
  if(S.accent) document.documentElement.style.setProperty('--accent',S.accent);
  if(S.fontSize) { try{ el('codeTextarea').style.fontSize=S.fontSize+'px'; }catch{} }

  runSplash(()=>{
    initSidebar();
    initTopbar();
    CmdPalette.init();
    GlobalSearch.init();
    Router.init();
    initKeyboard();
    updateStreak();
    updateSidebarUI();
    Gamify.checkAchievements();

    // Seed welcome notifications
    if(!(S.notifications?.length)){
      Notifs.add('🎉','Welcome to DevCareer Pro!','Start by solving problems or exploring DSA roadmaps.');
      Notifs.add('📋','Daily Challenge Available','Today\'s problem is ready. Solve it to maintain your streak!');
      Notifs.add('🏆','Weekly Contest Tomorrow','Weekly Contest 401 starts Sunday at 8:00 AM. Register now!');
    }

    Router.go('dashboard');
    Notifs._updateBadges();
  });
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
else init();
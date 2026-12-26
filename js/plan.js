// The floor plan of the palace: 6 wings, 5 floors each, one room per concept.
(function (GL) {
  GL.wings = {};
  GL.rooms = {};
  GL.bridges = [];

  function wing(id, w, floors) {
    w.id = id;
    w.floors = floors.map(([title, list], i) => ({
      n: i + 1, title,
      rooms: list.trim().split('\n').map((line, k) => {
        const [slug, name] = line.split('|').map(s => s.trim());
        const r = { id: `${id}/${slug}`, wing: id, floor: i + 1, pos: k, name, links: new Set() };
        GL.rooms[r.id] = r;
        return r.id;
      }),
    }));
    for (const f of w.floors) f.rooms.forEach((r, k) => { if (k) link(r, f.rooms[k - 1]); });
    GL.wings[id] = w;
  }
  function link(a, b, why) {
    if (!GL.rooms[a] || !GL.rooms[b]) throw new Error(`bad link ${a} - ${b}`);
    GL.rooms[a].links.add(b);
    GL.rooms[b].links.add(a);
    if (why) GL.bridges.push({ a, b, why });
  }

  wing('db', { name: 'The Archive', subject: 'Database Management Systems', short: 'DBMS', code: 'BCS501', hue: '#dc3f2f' }, [
    ['Introduction and the ER model', `
      files | DBMS vs file system
      schema3 | Three-schema architecture
      independence | Data independence
      models | Data models, schema and instance
      languages | DDL, DML, DCL and TCL
      structure | Overall database structure
      er | Entities, attributes, relationships
      cardinality | Mapping and participation constraints
      weak | Weak entity sets
      keys | Super, candidate, primary, foreign keys
      eer | Specialization, generalization, aggregation
      er2tables | Reducing an ER diagram to tables`],
    ['Relational model and SQL', `
      integrity | Integrity constraints
      algebra | Relational algebra operators
      joins | Joins, inner and outer
      division | Division
      calculus | Tuple and domain calculus
      sql | SQL basics and data types
      groupby | Aggregates, GROUP BY, HAVING
      subquery | Subqueries, IN and EXISTS
      sets | Set operations and NULL logic
      views | Views and indexes
      triggers | Triggers, cursors, procedures`],
    ['Normalization', `
      anomalies | Redundancy and update anomalies
      fd | Functional dependencies and Armstrong's axioms
      closure | Attribute closure and finding keys
      mincover | Canonical cover
      nf2 | 1NF and 2NF
      nf3 | Third normal form
      bcnf | Boyce-Codd normal form
      lossless | Lossless-join decomposition
      preserve | Dependency preservation
      nf4 | Multivalued dependencies and 4NF
      nf5 | Join dependencies, 5NF, inclusion dependence`],
    ['Transactions and distributed databases', `
      acid | ACID properties and transaction states
      schedules | Schedules and interleaving problems
      conflict | Conflict serializability
      viewser | View serializability
      recoverable | Recoverable, cascadeless, strict schedules
      log | Log-based recovery
      checkpoint | Checkpoints
      deadlock | Deadlock handling
      distributed | Distributed data storage
      twopc | Distributed commit and directory systems`],
    ['Concurrency control', `
      locks | Shared and exclusive locks
      twophase | Two-phase locking
      treelock | Graph-based protocols
      timestamp | Timestamp ordering and Thomas' write rule
      validation | Validation-based protocol
      granularity | Multiple granularity and intention locks
      mvcc | Multiversion schemes
      concrecovery | Recovery with concurrent transactions
      oracle | Case study: Oracle`],
  ]);

  wing('ai', { name: 'The Mind Court', subject: 'Artificial Intelligence', short: 'AI', code: 'BCAI501', hue: '#36a06b' }, [
    ['Introduction and agents', `
      whatis | What is AI? Four approaches
      history | Foundations, history and AI winters
      future | Applications, risks and the future
      agent | Agents and PEAS
      envs | Kinds of environment
      rational | Rationality
      agenttypes | Reflex, model, goal, utility, learning agents
      formulate | Formulating a problem as state space`],
    ['Problem solving and search', `
      searching | Measuring a search strategy
      bfs | BFS and uniform-cost search
      dfs | DFS, depth-limited, iterative deepening
      heuristic | Heuristics: admissible and consistent
      astar | Greedy best-first and A*
      andor | AND-OR search and belief states
      hill | Hill climbing
      anneal | Annealing, beam search, genetic algorithms
      csp | Constraint satisfaction problems
      propagate | Forward checking and arc consistency
      mrv | Backtracking with MRV, degree, LCV
      minimax | Minimax
      alphabeta | Alpha-beta pruning
      chance | Stochastic games and expectiminimax`],
    ['Knowledge representation', `
      logic | Knowledge bases and propositional logic
      fol | First-order logic
      translate | English to first-order logic
      unify | Unification
      forward | Forward chaining
      backward | Backward chaining
      prolog | Prolog
      cnf | Conversion to CNF and Skolemization
      resolution | Resolution refutation
      ontology | Categories, objects and ontologies
      events | Events, mental events and mental objects
      semnet | Semantic networks and description logics
      default | Reasoning with default information`],
    ['Software agents', `
      archi | Architectures for intelligent agents
      reactive | Reactive agents and subsumption
      bdi | Belief-desire-intention agents
      comm | Agent communication and speech acts
      negotiate | Negotiation
      bargain | Bargaining and auctions
      argue | Argumentation among agents
      trust | Trust and reputation`],
    ['Applications', `
      langmodel | Language models
      ir | Information retrieval
      ie | Information extraction
      nlp | Natural language processing
      mt | Machine translation
      speech | Speech recognition
      robot | Robot hardware
      perceive | Robot perception and localization
      motion | Planning to move
      control | Moving and control`],
  ]);

  wing('al', { name: 'The Labyrinth', subject: 'Design and Analysis of Algorithms', short: 'DAA', code: 'BCS503', hue: '#8a55b8' }, [
    ['Analysis and sorting', `
      analysis | Algorithms and how we measure them
      growth | Asymptotic notation
      recur | Recurrences and recursion trees
      master | Master theorem
      shell | Insertion sort and shell sort
      quick | Quicksort
      merge | Merge sort
      heap | Heaps and heapsort
      linear | Counting, radix and bucket sort
      lower | Lower bound, stability, comparing sorts
      select | Order statistics`],
    ['Advanced data structures', `
      rbtree | Red-black tree properties
      rbinsert | Red-black insertion
      rbdelete | Red-black deletion
      btree | B-tree structure
      btreeops | B-tree insertion and deletion
      binomial | Binomial heaps
      fibheap | Fibonacci heaps
      trie | Tries
      skiplist | Skip lists`],
    ['Divide and conquer, greedy', `
      dnc | Divide and conquer, binary search
      strassen | Strassen's matrix multiplication
      hull | Convex hull
      greedy | Greedy method and activity selection
      fracknap | Fractional knapsack
      reliability | Optimal reliability allocation
      graphs | Graph traversal: BFS, DFS, topological order
      kruskal | Kruskal's MST
      prim | Prim's MST
      dijkstra | Dijkstra's algorithm
      bellman | Bellman-Ford`],
    ['Dynamic programming, backtracking, branch and bound', `
      dp | Dynamic programming
      knapsack | 0/1 knapsack
      lcs | Longest common subsequence
      chain | Matrix chain multiplication
      floyd | Floyd-Warshall
      warshall | Transitive closure
      resource | Resource allocation
      subsets | Backtracking and sum of subsets
      queens | n-Queens
      coloring | Graph colouring
      hamilton | Hamiltonian cycles
      bnb | Branch and bound
      tsp | Travelling salesman`],
    ['Selected topics', `
      algebraic | Algebraic computation
      fft | Fast Fourier transform
      rabinkarp | Naive and Rabin-Karp matching
      kmp | Knuth-Morris-Pratt
      automata | Automaton and Boyer-Moore matching
      pnp | P and NP
      npc | NP-completeness and reductions
      approx | Approximation: vertex cover and set cover
      tspapprox | Approximating the travelling salesman
      random | Randomized algorithms`],
  ]);

  wing('da', { name: 'The Riverworks', subject: 'Data Analytics', short: 'DA', code: 'BCS052', hue: '#2f80d0' }, [
    ['Introduction and lifecycle', `
      sources | Sources and nature of data
      kinds | Structured, semi-structured, unstructured
      vs | Characteristics of data and the Vs
      platform | Big data platforms
      need | Need for analytics, descriptive to prescriptive
      scale | Evolution of analytic scalability
      process | Analytic process and tools
      reporting | Analysis vs reporting
      uses | Applications of analytics
      roles | Key roles in an analytics project
      phases | Lifecycle: discovery to model planning
      deploy | Lifecycle: model building to operationalize`],
    ['Data analysis', `
      regression | Linear regression
      logistic | Logistic regression and model fit
      multivariate | Multivariate analysis
      bayes | Bayesian modelling
      bayesnet | Bayesian networks and inference
      svm | Support vectors and kernels
      timeseries | Time series and linear systems
      chaos | Nonlinear dynamics
      rules | Rule induction
      neural | Neural networks: learning and generalisation
      competitive | Competitive learning
      pca | Principal component analysis
      fuzzy | Fuzzy logic and fuzzy models
      fuzzytree | Decision trees and fuzzy decision trees
      stochastic | Stochastic search methods`],
    ['Mining data streams', `
      stream | Stream data model and architecture
      computing | Stream computing and queries
      sampling | Sampling a stream
      bloom | Filtering with a Bloom filter
      distinct | Counting distinct: Flajolet-Martin
      moments | Estimating moments: AMS
      dgim | Counting ones in a window: DGIM
      decay | Decaying windows
      rtap | Real-time analytics platforms
      cases | Case studies: sentiment and stock markets`],
    ['Frequent itemsets and clustering', `
      itemsets | Frequent itemsets, support, confidence
      basket | Market-basket model and rules
      apriori | Apriori algorithm
      pcy | Large data in memory: PCY and friends
      limited | Limited-pass algorithms
      streamitems | Frequent itemsets in a stream
      clustering | Clustering and distance
      hierarchical | Hierarchical clustering
      kmeans | K-means
      clique | High dimensions: CLIQUE
      proclus | PROCLUS
      pattern | Frequent-pattern-based clustering
      noneuclid | Clustering in non-Euclidean space
      streamcluster | Clustering for streams and parallelism`],
    ['Frameworks and visualization', `
      mapreduce | MapReduce
      hdfs | Hadoop and HDFS
      pighive | Pig and Hive
      hbase | HBase
      nosql | NoSQL databases and CAP
      sharding | Sharding
      mapr | MapR and S3
      visual | Visual data analysis techniques
      interact | Interaction techniques
      rbasics | R: interface, import, data types
      rstats | R: descriptive statistics and EDA
      text | Analytics for unstructured data`],
  ]);

  wing('cc', { name: 'The Sky Docks', subject: 'Cloud Computing', short: 'Cloud', code: 'BCAM051', hue: '#ee7d2b' }, [
    ['Introduction to cloud computing', `
      define | What the cloud is: NIST 5-3-4
      evolution | Evolution of cloud computing
      parallel | Parallel computing principles
      distributed | Distributed computing principles
      traits | Cloud characteristics
      elastic | Elasticity and scalability
      ondemand | On-demand provisioning
      tradeoffs | Benefits and risks`],
    ['Cloud enabling technologies', `
      soa | Service-oriented architecture
      rest | REST and systems of systems
      webservices | Web services: SOAP, WSDL, UDDI
      pubsub | Publish-subscribe
      virtual | Virtualization and hypervisors
      virttypes | Full, para and hardware-assisted
      virtlevels | Implementation levels of virtualization
      virttools | Virtualization structures and tools
      cpu | CPU virtualization
      memory | Memory virtualization
      io | I/O virtualization
      recovery | Virtualization for disaster recovery`],
    ['Architecture, services and storage', `
      layers | Layered cloud architecture
      nist | NIST reference architecture
      deployment | Public, private, hybrid, community
      iaas | Infrastructure as a service
      paas | Platform as a service
      saas | Software as a service
      challenges | Architectural design challenges
      storage | Cloud storage and storage-as-a-service
      providers | Storage advantages and providers
      s3 | Amazon S3`],
    ['Resource management and security', `
      intercloud | Inter-cloud resource management
      provision | Resource provisioning methods
      exchange | Global exchange of cloud resources
      security | Security overview and shared responsibility
      threats | Cloud security challenges
      saassec | Software-as-a-service security
      governance | Security governance
      vmsec | Virtual machine security
      iam | Identity and access management
      standards | Security standards`],
    ['Technologies and advancements', `
      hadoop | Hadoop
      mapreduce | MapReduce on the cloud
      virtualbox | VirtualBox
      gae | Google App Engine
      gaeenv | Programming environment for App Engine
      openstack | OpenStack
      federation | Federation in the cloud
      fedlevels | Four levels of federation
      fedservices | Federated services and applications
      fedfuture | Future of federation`],
  ]);

  wing('ma', { name: 'The Observatory', subject: 'Engineering Mathematics I', short: 'Maths', code: 'BAS103', hue: '#f2bb2e' }, [
    ['Matrices', `
      rank | Rank and echelon form
      normal | Normal form
      inverse | Inverse by elementary transformations
      systems | Systems of linear equations
      dependence | Linear dependence of vectors
      eigen | Characteristic equation and eigenvalues
      eigenvec | Eigenvectors
      cayley | Cayley-Hamilton theorem
      complex | Hermitian, skew-Hermitian, unitary
      apps | Matrices at work in engineering`],
    ['Differential calculus I', `
      nth | nth derivatives
      leibnitz | Leibnitz theorem
      nthzero | nth derivative at x = 0
      tracing | Curve tracing
      partial | Partial derivatives
      euler | Euler's theorem
      eulerded | Euler deductions
      total | Total derivative`],
    ['Differential calculus II', `
      taylor | Taylor and Maclaurin, one variable
      taylor2 | Taylor in two variables
      extrema | Maxima and minima
      lagrange | Lagrange multipliers
      jacobian | Jacobians
      dependence2 | Functional dependence
      errors | Approximation of errors`],
    ['Multiple integration', `
      double | Double integrals
      order | Change of order of integration
      variables | Change of variables
      triple | Triple integrals
      gamma | Gamma function
      beta | Beta function and its link to gamma
      dirichlet | Dirichlet's integral
      liouville | Liouville's extension
      areas | Areas and volumes`],
    ['Vector calculus', `
      grad | Gradient
      directional | Directional derivative
      divergence | Divergence
      curl | Curl
      potential | Scalar potential
      line | Line integrals and work
      surface | Surface integrals and flux
      volume | Volume integrals
      green | Green's theorem
      stokes | Stokes' theorem
      gauss | Gauss divergence theorem`],
  ]);

  // Bridges: the same idea turning up in two places. Playing both rooms together is the best combo in the game.
  `
  db/views | al/btree | A database index is a B-tree: wide nodes, because one disk read should decide a lot.
  db/deadlock | al/graphs | A deadlock is a cycle in the wait-for graph, and depth-first search finds it.
  db/conflict | al/graphs | A schedule is serializable when its precedence graph can be topologically sorted.
  db/closure | al/warshall | Attribute closure is reachability: keep adding what you can reach until nothing new appears.
  db/closure | ai/forward | Closing a set of attributes under FDs is forward chaining on Horn rules.
  db/calculus | ai/fol | Tuple relational calculus is first-order logic asking questions about tables.
  db/division | ai/fol | "For all" hides inside division, and SQL writes it as NOT EXISTS ... NOT EXISTS.
  db/distributed | cc/distributed | Same bargain: spread the data out, then pay for it in coordination.
  db/distributed | da/sharding | Horizontal fragmentation grew up and changed its name to sharding.
  db/twopc | da/nosql | Two-phase commit buys consistency with availability. NoSQL often makes the opposite trade.
  db/log | cc/recovery | A write-ahead log and a disaster recovery plan make one promise: replay what survived.
  db/checkpoint | cc/recovery | A checkpoint and a VM snapshot both cap how far back you must go.
  db/groupby | da/apriori | Frequent items are GROUP BY item HAVING COUNT(*) >= s. Apriori makes the pairs affordable.
  db/groupby | da/mapreduce | The shuffle in MapReduce is a GROUP BY across a thousand machines.
  db/mvcc | cc/s3 | Object versioning keeps old copies so that readers and writers never have to fight.
  db/er | ai/semnet | An ER diagram and a semantic network draw the same picture: things, and how they relate.
  db/eer | ai/ontology | Generalization in ER is the subclass relation in an ontology.
  db/sql | da/pighive | Hive lets you write SQL and quietly turns it into a chain of batch jobs.
  db/triggers | cc/pubsub | A trigger is a subscriber that lives inside the database.
  db/timestamp | cc/distributed | Ordering events without a shared clock is the oldest headache in distributed systems.
  ai/astar | al/dijkstra | Set the heuristic to zero and A* becomes Dijkstra.
  ai/bfs | al/dijkstra | Uniform-cost search is Dijkstra that stops when it reaches the goal.
  ai/dfs | al/graphs | Iterative deepening is depth-first search run again and again to get breadth-first answers.
  ai/mrv | al/subsets | CSP search is plain backtracking that picks its battles well.
  ai/csp | al/coloring | Map colouring is the classic CSP, and it is NP-complete.
  ai/csp | al/queens | n-Queens is a CSP: one variable per column, no two values in conflict.
  ai/alphabeta | al/bnb | Alpha-beta and branch and bound both skip whatever a bound proves hopeless.
  ai/minimax | ma/extrema | A minimax value is a saddle point: highest one way, lowest the other.
  ai/hill | ma/grad | Hill climbing in a smooth landscape means following the gradient.
  ai/anneal | da/stochastic | Annealing and genetic search accept a bad step now to escape a trap later.
  ai/langmodel | da/bayes | Machine translation and speech both split P(words | signal) with Bayes' rule.
  ai/langmodel | da/neural | Today's language models are neural networks trained to guess the next token.
  ai/speech | al/fft | A speech recogniser first turns sound into frequencies with an FFT.
  ai/speech | da/bayesnet | A hidden Markov model is a Bayesian network unrolled through time.
  ai/ir | da/text | TF-IDF ranks search results and turns raw text into numbers.
  ai/ir | al/trie | Autocomplete walks a trie, one letter per step.
  ai/perceive | da/bayes | A robot's belief is a prior, and every sensor reading is a Bayesian update.
  ai/motion | al/dijkstra | Turn free space into a graph and motion planning becomes shortest path.
  ai/comm | cc/pubsub | Agents and services both talk by messages, not by reaching into each other.
  ai/bargain | cc/exchange | Spot markets for compute are auctions between agents.
  ai/trust | cc/iam | Reputation is trust you compute. IAM is trust you configure.
  al/kruskal | da/hierarchical | Single-link clustering is Kruskal's algorithm stopped early.
  al/hull | da/svm | Support vectors sit on the edges of the two classes' convex hulls.
  al/fft | ma/complex | The Fourier matrix, suitably scaled, is unitary: it turns a signal without stretching it.
  al/fft | da/timeseries | An FFT shows which rhythms a time series is made of.
  al/strassen | ma/inverse | Multiply matrices faster and you can invert them faster too.
  al/random | da/sampling | A fair random sample can speak for data you will never have time to read.
  al/skiplist | da/distinct | Both trust coin flips: a run of k heads hints at about 2^k tries.
  al/rabinkarp | da/bloom | Hash first, look closely later. Both accept the odd false alarm.
  al/heap | da/streamitems | Keeping the top k of a stream is a job for a small heap.
  al/merge | da/mapreduce | Between map and reduce sits an enormous external merge sort.
  al/dnc | da/mapreduce | MapReduce is divide and conquer with a cluster for a call stack.
  al/resource | cc/provision | Handing out servers is the resource allocation problem with a monthly bill.
  al/fracknap | cc/provision | Best value per unit first: the greedy instinct behind filling machines.
  al/reliability | cc/tradeoffs | Two weak copies in parallel can beat one strong one. Clouds are built on it.
  al/tsp | ai/hill | When an exact tour is hopeless, start with any tour and keep swapping.
  al/pnp | cc/standards | Encryption is a bet that some problems stay hard.
  da/pca | ma/eigenvec | Principal components are the eigenvectors of the covariance matrix.
  da/pca | ma/eigen | Each eigenvalue tells you how much variance its direction explains.
  da/regression | ma/extrema | Least squares: set two partial derivatives to zero and solve.
  da/regression | ma/systems | The normal equations are just a linear system.
  da/svm | ma/lagrange | The widest margin is a Lagrange multiplier problem.
  da/logistic | ma/grad | With no closed form, logistic regression walks down the gradient.
  da/neural | ma/total | Backpropagation is the chain rule, done carefully and in reverse.
  da/chaos | ma/jacobian | Eigenvalues of the Jacobian say whether a small push dies out or explodes.
  da/bayes | ma/beta | The Beta distribution is the natural prior for an unknown probability.
  da/hdfs | cc/hadoop | One system, two syllabi: blocks, replicas and a NameNode that remembers where.
  da/mapreduce | cc/mapreduce | Map, shuffle, reduce. Learn it once, answer it in two papers.
  da/mapr | cc/s3 | Object storage became the floor that analytics stands on.
  db/fd | ai/logic | A functional dependency is an implication, and Armstrong's axioms are a complete proof system for it.
  db/triggers | ai/reactive | Event, condition, action: a trigger is a simple reflex agent living in a table.
  db/deadlock | ai/negotiate | Two stubborn agents with nothing they will concede are a deadlock.
  db/algebra | ai/ir | A database returns what matches exactly. A search engine ranks what might.
  db/joins | al/merge | A sort-merge join is the last step of merge sort, run on two tables.
  db/treelock | al/btree | Locking hand over hand down a tree is how a B-tree survives many writers at once.
  db/nf3 | da/nosql | Normalization removes copies to keep writes safe. NoSQL keeps copies to make reads fast.
  db/models | da/kinds | Structured data has its schema decided first. Semi-structured data carries its own along.
  db/independence | cc/virtual | Virtualization is data independence for hardware: change what is underneath and nobody above notices.
  ai/formulate | al/graphs | A state space is a graph so big that you never draw all of it.
  ai/anneal | al/random | A little randomness gets you out of corners that careful steps lead you into.
  ai/resolution | al/npc | Satisfiability sits under both: resolution tries to refute it, and Cook proved it NP-complete.
  ai/speech | al/dp | The Viterbi algorithm that decodes speech is dynamic programming over time.
  ai/ie | al/automata | Simple text patterns, from dates to email addresses, are matched by finite automata.
  ai/agenttypes | da/neural | A learning agent needs a part that can change with experience. This is that part.
  ai/default | da/fuzzy | Classical logic is all or nothing. Defaults allow exceptions, and fuzzy sets allow degrees.
  ai/nlp | da/text | Language is unstructured data with rules it keeps breaking.
  ai/semnet | da/nosql | A graph database stores what a semantic network draws: nodes, and named links between them.
  ai/ontology | da/hierarchical | One tree of categories is designed by people. The other is found in the data.
  ai/trust | da/decay | Old behaviour should count for less, so reputation can use a decaying window too.
  ai/agent | cc/elastic | An autoscaler is an agent: load is what it senses, servers are how it acts.
  ai/archi | cc/layers | Layered agents and layered clouds share a trick: each level can ignore the ones below.
  ai/control | ma/nth | Position, velocity, acceleration, jerk: a robot's motion is a stack of derivatives.
  ai/perceive | ma/jacobian | An extended Kalman filter tracks a robot by linearizing its motion with a Jacobian.
  ai/motion | ma/potential | A potential field pulls a robot downhill to its goal and pushes it away from walls.
  al/select | da/rstats | The median is an order statistic, and you can find it without sorting.
  al/trie | da/apriori | Apriori can keep its candidates in a trie, so shared prefixes are walked once.
  al/greedy | da/rules | Rule induction is greedy: take the best rule, remove what it covers, repeat.
  al/greedy | da/fuzzytree | A decision tree is grown greedily, one best split at a time.
  al/growth | da/scale | Big data is where the gap between n and n squared stops being theory.
  al/analysis | cc/parallel | The part of an algorithm that must run in order is what Amdahl's law charges you for.
  al/knapsack | cc/virtual | Packing virtual machines onto hosts is a knapsack problem played many times at once.
  al/recur | ma/cayley | Fibonacci numbers are powers of a 2 by 2 matrix, and Cayley-Hamilton explains the recurrence.
  al/algebraic | ma/taylor | Horner's rule is how a Taylor polynomial actually gets evaluated.
  al/lower | ma/gamma | The sorting bound is log of n factorial, and the Gamma function is where n factorial really lives.
  al/random | ma/areas | Throw random points and count: Monte Carlo finds areas that integration cannot.
  al/graphs | ma/apps | Powers of an adjacency matrix count the walks in a graph.
  da/stream | cc/pubsub | Streams usually arrive through a publish-subscribe broker such as Kafka.
  da/nosql | cc/distributed | CAP: when the network splits, choose between answering and being right.
  da/scale | cc/evolution | Analytics moved to the data, and then both of them moved to the cloud.
  da/multivariate | ma/dependence | Multicollinearity is linear dependence wearing a statistics badge.
  da/timeseries | ma/eigen | A linear system evolves by powers of a matrix, and its eigenvalues decide its fate.
  da/kmeans | ma/extrema | The mean minimizes squared distance, which is exactly why k-means moves there.
  cc/parallel | ma/systems | Supercomputers are ranked by how fast they solve Ax = b.
  cc/mapreduce | ma/eigenvec | PageRank finds an eigenvector the size of the web, one MapReduce round at a time.
  `.trim().split('\n').forEach(s => { const [a, b, why] = s.split('|').map(x => x.trim()); link(a, b, why); });

  GL.wingIds = Object.keys(GL.wings);
  GL.roomIds = Object.keys(GL.rooms);
  GL.bridgeOf = (a, b) => GL.bridges.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));

  // Content packs call this: GL.fill('db', 1, { acid: {...}, ... })
  GL.fill = (w, floor, rooms) => {
    for (const k in rooms) {
      const r = GL.rooms[`${w}/${k}`];
      if (!r || r.floor !== floor) throw new Error(`no room ${w}/${k} on floor ${floor}`);
      Object.assign(r, rooms[k]);
    }
  };
})(globalThis.GL || (globalThis.GL = {}));

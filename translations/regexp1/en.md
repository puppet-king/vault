---
title: "Regular Expression Matching Can Be Simple And Fast"
date: 2007-01-01
---

# Regular Expression Matching Can Be Simple And Fast

> [返回中文译版](./index.md) · Source: [https://swtch.com/~rsc/regexp/regexp1.html](https://swtch.com/~rsc/regexp/regexp1.html)

*(but is slow in Java, Perl, PHP, Python, Ruby, ...)* — Russ Cox, January 2007

## Introduction

This is a tale of two approaches to regular expression matching.
One of them is in widespread use in the
standard interpreters for many languages, including Perl.
The other is used only in a few places, notably most implementations
of awk and grep.
The two approaches have wildly different
performance characteristics:

- **Literal characters**:
```c
default:
	s = state(*p, NULL, NULL);
	push(frag(s, list1(&s->out)));
	break;
```
![Literal character NFA](/images/regexp1/fig14.webp)

- **Catenation**:
```c
case '.':
	e2 = pop();
	e1 = pop();
	patch(e1.out, e2.start);
	push(frag(e1.start, e2.out));
	break;
```
![Catenation NFA](/images/regexp1/fig15.webp)

- **Alternation**:
```c
case '|':
	e2 = pop();
	e1 = pop();
	s = state(Split, e1.start, e2.start);
	push(frag(s, append(e1.out, e2.out)));
	break;
```
![Alternation NFA](/images/regexp1/fig16.webp)

- **Zero or one**:
```c
case '?':
	e = pop();
	s = state(Split, e.start, NULL);
	push(frag(s, append(e.out, list1(&s->out1))));
	break;
```
![Zero or one NFA](/images/regexp1/fig17.webp)

- **Zero or more**:
```c
case '*':
	e = pop();
	s = state(Split, e.start, NULL);
	patch(e.out, s);
	push(frag(s, list1(&s->out1)));
	break;
```
![Zero or more NFA](/images/regexp1/fig18.webp)

- **One or more**:
```c
case '+':
	e = pop();
	s = state(Split, e.start, NULL);
	patch(e.out, s);
	push(frag(e.start, list1(&s->out1)));
	break;
```
![One or more NFA](/images/regexp1/fig19.webp)

## Implementation: Simulating the NFA

Now that the NFA has been built, we need to simulate it.
The simulation requires tracking
`State`
sets, which are stored as a simple array list:

```
struct List
{
	State **s;
	int n;
};
```

The simulation uses two lists:
`clist`
is the current set of states that the NFA is in,
and
`nlist`
is the next set of states that the NFA will be in,
after processing the current character.
The execution loop initializes
`clist`
to contain just the start state and then
runs the machine one step at a time.

```
int
match(State *start, char *s)
{
	List *clist, *nlist, *t;

	/* l1 and l2 are preallocated globals */
	clist = startlist(start, &l1);
	nlist = &l2;
	for(; *s; s++){
		step(clist, *s, nlist);
		t = clist; clist = nlist; nlist = t;	/* swap clist, nlist */
	}
	return ismatch(clist);
}
```

To avoid allocating on every iteration of the loop,
`match`
uses two preallocated lists
`l1`
and
`l2`
as
`clist`
and
`nlist`,
swapping the two after each step.

If the final state list contains the matching state,
then the string matches.

```
int
ismatch(List *l)
{
	int i;

	for(i=0; i<l->n; i++)
		if(l->s[i] == matchstate)
			return 1;
	return 0;
}
```

`Addstate`
adds a state to the list,
but not if it is already on the list.
Scanning the entire list for each add would be inefficient;
instead the variable
`listid`
acts as a list generation number.
When
`addstate`
adds
`s`
to a list,
it records
`listid`
in
`s->lastlist`.
If the two are already equal,
then
`s`
is already on the list being built.
`Addstate`
also follows unlabeled arrows:
if
`s`
is a
`Split`
state with two unlabeled arrows to new states,
`addstate`
adds those states to the list instead of
`s`.

```
void
addstate(List *l, State *s)
{
	if(s == NULL || s->lastlist == listid)
		return;
	s->lastlist = listid;
	if(s->c == Split){
		/* follow unlabeled arrows */
		addstate(l, s->out);
		addstate(l, s->out1);
		return;
	}
	l->s[l->n++] = s;
}
```

`Startlist`
creates an initial state list by adding just the start state:

```
List*
startlist(State *s, List *l)
{
	listid++;
	l->n = 0;
	addstate(l, s);
	return l;
}
```

Finally,
`step`
advances the NFA past a single character, using
the current list
`clist`
to compute the next list
`nlist`.

```
void
step(List *clist, int c, List *nlist)
{
	int i;
	State *s;

	listid++;
	nlist->n = 0;
	for(i=0; i<clist->n; i++){
		s = clist->s[i];
		if(s->c == c)
			addstate(nlist, s->out);
	}
}
```

## Performance

The C implementation just described was not written with performance in mind.
Even so, a slow implementation of a linear-time algorithm
can easily outperform a fast implementation of an
exponential-time algorithm once the exponent is large enough.
Testing a variety of popular regular expression engines on
a so-called pathological regular expression demonstrates this nicely.

Consider the regular expression
`a?nan`.
It matches the string
`an`
when the
`a?`
are chosen not to match any letters,
leaving the entire string to be matched by the
`an`.
Backtracking regular expression implementations
implement the zero-or-one
`?`
by first trying one and then zero.
There are
_n_
such choices to make, a total of
2_n_ possibilities.
Only the very last
possibility—choosing zero for all the `?`—will lead to a match.
The backtracking approach thus requires
_O_(2_n_) time, so it will not scale much beyond _n_ =25.

In contrast, Thompson's algorithm maintains state lists of length
approximately _n_ and processes the string, also of length _n_,
for a total of _O_( _n_ 2) time.
(The run time is superlinear,
because we are not keeping the regular expression constant
as the input grows.
For a regular expression of length _m_ run on text of length _n_,
the Thompson NFA requires _O_( _mn_) time.)

The following graph plots time required to check whether
`a?nan`
matches
`an`:

|     |
| --- |
| ![Performance graph](/images/regexp1/grep1p.webp)<br>regular expression and text size _n_<br>`a?`_n_`a`_n_<br>matching <br>`a`_n_ |

Notice that the graph's _y_-axis has a logarithmic scale,
in order to be able to see a wide variety of times on a single graph.

From the graph it is clear that Perl, PCRE, Python, and Ruby are
all using recursive backtracking.
PCRE stops getting the right answer at
_n_ =23,
because it aborts the recursive backtracking after a maximum number
of steps.
As of Perl 5.6, Perl's regular expression engine is
[said to memoize](http://perlmonks.org/index.pl?node_id=502408)
the recursive backtracking search, which should, at some memory cost,
keep the search from taking exponential amounts of time
unless backreferences are being used.
As the performance graph shows, the memoization is not complete:
Perl's run time grows exponentially even though there
are no backreferences
in the expression.
Although not benchmarked here, Java uses a backtracking
implementation too.
In fact, the
`java.util.regex`
interface requires a backtracking
implementation, because arbitrary Java code
can be substituted into the matching path.
PHP uses the PCRE library.

The thick blue line is the C implementation of Thompson's algorithm given above.
Awk, Tcl, GNU grep, and GNU awk
build DFAs, either precomputing them or using the on-the-fly
construction described in the next section.

Some might argue that this test is unfair to
the backtracking implementations, since it focuses on an
uncommon corner case.
This argument misses the point:
given a choice between an implementation
with a predictable, consistent, fast running time on all inputs
or one that usually runs quickly but can take
years of CPU time (or more) on some inputs,
the decision should be easy.
Also, while examples as dramatic as this one
rarely occur in practice, less dramatic ones do occur.
Examples include using
`(.*)``(.*)``(.*)``(.*)``(.*)`
to split five space-separated fields, or using
alternations where the common cases
are not listed first.
As a result, programmers often learn which constructs are
expensive and avoid them, or they turn to so-called
[optimizers](http://search.cpan.org/~dankogai/Regexp-Optimizer-0.15/lib/Regexp/Optimizer.pm).
Using Thompson's NFA simulation does not require such adaptation:
there are no expensive regular expressions.

## Caching the NFA to build a DFA

Recall that DFAs are more efficient to execute than NFAs,
because DFAs are only ever in one state at a time: they never
have a choice of multiple next states.
Any NFA can be converted into an equivalent DFA
in which each DFA state corresponds to a
list of NFA states.

For example, here is the NFA we used earlier for
`abab|abbb`,
with state numbers added:

![NFA for abab|abbb](/images/regexp1/fig20.webp)

The equivalent DFA would be:

![DFA for abab|abbb](/images/regexp1/fig21.webp)

Each state in the DFA corresponds to a list of
states from the NFA.

In a sense, Thompson's NFA simulation is
executing the equivalent DFA: each
`List`
corresponds to some DFA state,
and the
`step`
function is computing, given a list and a next character,
the next DFA state to enter.
Thompson's algorithm simulates the DFA by
reconstructing each DFA state as it is needed.
Rather than throw away this work after each step,
we could cache the
`Lists`
in spare memory, avoiding the cost of repeating the computation
in the future
and essentially computing the equivalent DFA as it is needed.
This section presents the implementation of such an approach.
Starting with the NFA implementation from the previous section,
we need to add less than 100 lines to build a DFA implementation.

To implement the cache, we first introduce a new data type
that represents a DFA state:

```
struct DState
{
	List l;
	DState *next[256];
	DState *left;
	DState *right;
};
```

A
`DState`
is the cached copy of the list
`l`.
The array
`next`
contains pointers to the next state for each
possible input character:
if the current state is
`d`
and the next input character is
`c`,
then
`d->next[c]`
is the next state.
If
`d->next[c]`
is null, then the next state has not been computed yet.
`Nextstate`
computes, records, and returns the next state
for a given state and character.

The regular expression match follows
`d->next[c]`
repeatedly, calling
`nextstate`
to compute new states as needed.

```
int
match(DState *start, char *s)
{
	int c;
	DState *d, *next;

	d = start;
	for(; *s; s++){
		c = *s & 0xFF;
		if((next = d->next[c]) == NULL)
			next = nextstate(d, c);
		d = next;
	}
	return ismatch(&d->l);
}
```

All the
`DStates`
that have been computed need to be saved in a
structure that lets us look up a
`DState`
by its
`List`.
To do this, we arrange them
in a binary tree
using the sorted
`List`
as the key.
The
`dstate`
function returns the
`DState`
for a given
`List`,
allocating one if necessary:

```
DState*
dstate(List *l)
{
	int i;
	DState **dp, *d;
	static DState *alldstates;

	qsort(l->s, l->n, sizeof l->s[0], ptrcmp);

	/* look in tree for existing DState */
	dp = &alldstates;
	while((d = *dp) != NULL){
		i = listcmp(l, &d->l);
		if(i < 0)
			dp = &d->left;
		else if(i > 0)
			dp = &d->right;
		else
			return d;
	}

	/* allocate, initialize new DState */
	d = malloc(sizeof *d + l->n*sizeof l->s[0]);
	memset(d, 0, sizeof *d);
	d->l.s = (State**)(d+1);
	memmove(d->l.s, l->s, l->n*sizeof l->s[0]);
	d->l.n = l->n;

	/* insert in tree */
	*dp = d;
	return d;
}
```

Nextstate runs the NFA
`step`
and returns the corresponding
`DState`:

```
DState*
nextstate(DState *d, int c)
{
	step(&d->l, c, &l1);
	return d->next[c] = dstate(&l1);
}
```

Finally, the DFA's start state is the
`DState`
corresponding to the NFA's start list:

```
DState*
startdstate(State *start)
{
	return dstate(startlist(start, &l1));
}
```

(As in the NFA simulation,
`l1`
is a preallocated
`List`.)

The
`DStates`
correspond to DFA states, but the DFA is only built as needed:
if a DFA state has not been encountered during the search,
it does not yet exist in the cache.
An alternative would be to compute the entire DFA at once.
Doing so would make
`match`
a little faster by removing the conditional branch,
but at the cost of increased startup time and
memory use.

One might also worry about bounding the amount of
memory used by the on-the-fly DFA construction.
Since the
`DStates`
are only a cache of the
`step`
function, the implementation of
`dstate`
could choose to throw away the entire DFA so far
if the cache grew too large.
This cache replacement policy
only requires a few extra lines of code in
`dstate`
and in
`nextstate`,
plus around 50 lines of code for memory management.
An implementation is
[available online](https://swtch.com/~rsc/regexp/).
( [Awk](http://cm.bell-labs.com/cm/cs/awkbook/)
uses a similar limited-size cache strategy,
with a fixed limit of 32 cached states; this explains the discontinuity
in its performance at _n_ =28 in the graph above.)

NFAs derived from regular expressions
tend to exhibit good locality: they visit the same states
and follow the same transition arrows over and over
when run on most texts.
This makes the caching worthwhile: the first time an arrow
is followed, the next state must be computed as in the NFA
simulation, but future traversals of the arrow are just
a single memory access.
Real DFA-based implementations can make use
of additional optimizations to run even faster.
A companion article (not yet written) will explore
DFA-based regular expression implementations in more detail.

## Real world regular expressions

Regular expression usage in real programs
is somewhat more complicated than what the regular expression
implementations described above can handle.
This section briefly describes the common complications;
full treatment of any of these is beyond the scope of this
introductory article.

_Character classes_.
A character class, whether
`[0-9]`
or
`\w`
or
`.` (dot),
is just a concise representation of an alternation.
Character classes can be expanded into alternations
during compilation, though it is more efficient to add
a new kind of NFA node to represent them explicitly.
[POSIX](http://www.opengroup.org/onlinepubs/009695399/basedefs/xbd_chap09.html)
defines special character classes
like `[[:upper:]]` that change meaning
depending on the current locale, but the hard part of
accommodating these is determining their meaning,
not encoding that meaning into an NFA.

_Escape sequences_.
Real regular expression syntaxes need to handle
escape sequences, both as a way to match metacharacters
(`\(`,
`\)`,
`\\`,
etc.)
and to specify otherwise difficult-to-type characters such as
`\n`.

_Counted repetition_.
Many regular expression implementations provide a counted
repetition operator
`{n}`
to match exactly
_n_
strings matching a pattern;
`{` _n_`,` _m_`}`
to match at least
_n_
but no more than
_m_;
and
`{` _n_`,}`
to match
_n_
or more.
A recursive backtracking implementation can implement
counted repetition using a loop; an NFA or DFA-based
implementation must expand the repetition:
_e_`{3}`
expands to
_eee_;
_e_`{3,5}`
expands to
_eeee_`?` _e_`?`,
and
_e_`{3,}`
expands to
_eee_`+`.

_Submatch extraction_.
When regular expressions are used for splitting or parsing strings,
it is useful to be able to find out which sections of the input string
were matched by each subexpression.
After a regular expression like
`([0-9]+-[0-9]+-[0-9]+)``([0-9]+:[0-9]+)`
matches a string (say a date and time),
many regular expression engines make the
text matched by each parenthesized expression
available.
For example, one might write in Perl:

```
if(/([0-9]+-[0-9]+-[0-9]+) ([0-9]+:[0-9]+)/){
	print "date: $1, time: $2\n";
}
```

The extraction of submatch boundaries has been mostly ignored
by computer science theorists, and it is perhaps the most
compelling argument for using recursive backtracking.
However, Thompson-style algorithms can be adapted to
track submatch boundaries without giving up efficient performance.
The Eighth Edition Unix
_regexp_(3)
library implemented such an algorithm as early as 1985,
though as explained below,
it was not very widely used or even noticed.

_Unanchored matches_.
This article has assumed that regular expressions
are matched against an entire input string.
In practice, one often wishes to find a substring
of the input that matches the regular expression.
Unix tools traditionally return the longest matching substring
that starts at the leftmost possible point in the input.
An unanchored search for
_e_
is a special case
of submatch extraction: it is like searching for
`.*(e).*`
where the first
`.*`
is constrained to match as short a string as possible.

_Non-greedy operators_.
In traditional Unix regular expressions, the repetition operators
`?`,
`*`,
and
`+`
are defined to match as much of the string as possible while
still allowing the entire regular expression to match:
when matching
`(.+)(.+)`
against
`abcd`,
the first
`(.+)`
will match
`abc`,
and the second
will match
`d`.
These operators are now called
_greedy_.
Perl introduced
`??`,
`*?`,
and
`+?`
as non-greedy versions, which match as little of the string
as possible while preserving the overall match:
when matching
`(.+?)(.+?)`
against
`abcd`,
the first
`(.+?)`
will match only
`a`,
and the second
will match
`bcd.`
By definition, whether an operator is greedy
cannot affect whether a regular expression matches a
particular string as a whole; it only affects the
choice of submatch boundaries.
The backtracking algorithm admits a simple implementation
of non-greedy operators:
try the shorter match before the longer one.
For example, in a standard backtracking implementation,
`e?`
first tries using
_e_
and then tries not using it;
`e??`
uses the other order.
The submatch-tracking variants of Thompson's algorithm
can be adapted to accommodate non-greedy operators.

_Assertions_.
The traditional regular expression metacharacters
`^`
and
`$`
can be viewed as
_assertions_
about the text around them:
`^`
asserts that the previous character
is a newline (or the beginning of the string),
while
`$`
asserts that the next character is a newline
(or the end of the string).
Perl added more assertions, like
the word boundary
`\b`,
which asserts that
the previous character is alphanumeric but the next
is not, or vice versa.
Perl also generalized the idea to arbitrary
conditions called lookahead assertions:
`(?=` _re_`)`
asserts that the text after the current input position matches
_re_,
but does not actually advance the input position;
`(?!` _re_`)`
is similar but
asserts that the text does not match
_re_.
The lookbehind assertions
`(?<=` _re_`)`
and
`(?<!` _re_`)`
are similar but make assertions about the text
before the current input position.
Simple assertions like
`^`,
`$`,
and
`\b`
are easy to accommodate in an NFA,
delaying the match one byte for forward assertions.
The generalized assertions
are harder to accommodate but in principle could
be encoded in the NFA.

_Backreferences_.
As mentioned earlier, no one knows how to
implement regular expressions with backreferences efficiently,
though no one can prove that it's impossible either.
(Specifically, the
[problem is NP-complete](http://perl.plover.com/NPC/NPC-3SAT.html), meaning that if
someone did find an efficient implementation, that would
be _major_ news to computer scientists and would
win a [million dollar prize](http://www.claymath.org/Popular_Lectures/Minesweeper/).)
The simplest, most effective strategy for backreferences,
taken by the original awk and egrep, is not to implement them.
This strategy is no longer practical: users have come to
rely on backreferences for at least occasional use,
and backreferences are part of
the
[POSIX standard for regular expressions](http://www.opengroup.org/onlinepubs/009695399/basedefs/xbd_chap09.html).
Even so, it would be reasonable to use Thompson's NFA simulation
for most regular expressions, and only bring out
backtracking when it is needed.
A particularly clever implementation could combine the two,
resorting to backtracking only to accommodate the backreferences.

_Backtracking with memoization_.
Perl's approach of using memoization to avoid exponential blowup
during backtracking
when possible is a good one. At least in theory, it should make
Perl's regular expressions behave more like an NFA and
less like backtracking.
Memoization does not completely solve the problem, though:
the memoization itself requires a memory footprint roughly
equal to the size of the text times the size of the regular expression.
Memoization also does not address the issue of the stack space used
by backtracking, which is linear in the size of the text:
matching long strings typically causes a backtracking
implementation to run out of stack space:

```
$ perl -e '("a" x 100000) =~ /^(ab?)*$/;'
Segmentation fault (core dumped)
$
```

_Character sets_.
Modern regular expression implementations must deal with
large non-ASCII character sets such as Unicode.
The
[Plan 9 regular expression library](https://swtch.com/plan9port/unix/)
incorporates Unicode by running an NFA with a
single Unicode character as the input character for each step.
That library separates the running of the NFA from decoding
the input, so that the same regular expression matching code
is used for both
[UTF-8](http://plan9.bell-labs.com/sys/doc/utf.html)
and wide-character inputs.

## History and References

Michael Rabin and Dana Scott
introduced non-deterministic finite automata
and the concept of non-determinism in 1959
\[ [7](https://swtch.com/~rsc/regexp/regexp1.html#rabin-scott)\],
showing that NFAs can be simulated by
(potentially much larger) DFAs in which
each DFA state corresponds to a set of NFA states.
(They won the Turing Award in 1976 for the introduction
of the concept of non-determinism in that paper.)

R. McNaughton and H. Yamada
\[ [4](https://swtch.com/~rsc/regexp/regexp1.html#mcnaughton-yamada)\]
and
Ken Thompson
\[ [9](https://swtch.com/~rsc/regexp/regexp1.html#thompson)\]
are commonly credited with giving the first constructions
to convert regular expressions into NFAs,
even though neither paper mentions the
then-nascent concept of an NFA.
McNaughton and Yamada's construction
creates a DFA,
and Thompson's construction creates IBM 7094 machine code,
but reading between the lines one can
see latent NFA constructions underlying both.
Regular expression to NFA constructions differ only in how they encode
the choices that the NFA must make.
The approach used above, mimicking Thompson,
encodes the choices with explicit choice
nodes
(the
`Split`
nodes above)
and unlabeled arrows.
An alternative approach,
the one most commonly credited to McNaughton and Yamada,
is to avoid unlabeled arrows, instead allowing NFA states to
have multiple outgoing arrows with the same label.
McIlroy
\[ [3](https://swtch.com/~rsc/regexp/regexp1.html#mcilroy)\]
gives a particularly elegant implementation of this approach
in Haskell.

Thompson's regular expression implementation
was for his QED editor running on the CTSS
\[ [10](https://swtch.com/~rsc/regexp/regexp1.html#vanvleck)\]
operating
system on the IBM 7094.
A copy of the editor can be found in archived CTSS sources
\[ [5](https://swtch.com/~rsc/regexp/regexp1.html#pierce)\].
L. Peter Deutsch and Butler Lampson
\[ [1](https://swtch.com/~rsc/regexp/regexp1.html#deutsch-lampson)\]
developed the first QED, but
Thompson's reimplementation was the first to use
regular expressions.
Dennis Ritchie, author of yet another QED implementation,
has documented the early history of the QED editor
\[ [8](https://swtch.com/~rsc/regexp/regexp1.html#ritchie)\]
(Thompson, Ritchie, and Lampson later won
Turing awards for work unrelated to QED or finite automata.)

Thompson's paper marked the
beginning of a long line of regular expression implementations.
Thompson chose not to use his algorithm when
implementing the text editor ed, which appeared in
First Edition Unix (1971), or in its descendant grep,
which first appeared in the Fourth Edition (1973).
Instead, these venerable Unix tools used
recursive backtracking!
Backtracking was justifiable because the
regular expression syntax was quite limited:
it omitted grouping parentheses and the
`|`,
`?`,
and
`+`
operators.
Al Aho's egrep,
which first appeared in the Seventh Edition (1979),
was the first Unix tool to provide
the full regular expression syntax, using a
precomputed DFA.
By the Eighth Edition (1985), egrep computed the DFA on the fly,
like the implementation given above.

While writing the text editor sam
\[ [6](https://swtch.com/~rsc/regexp/regexp1.html#pike)\]
in the early 1980s,
Rob Pike wrote a new regular expression implementation,
which Dave Presotto extracted into a library that
appeared in the Eighth Edition.
Pike's implementation
incorporated submatch tracking into an efficient NFA simulation
but, like the rest of the Eighth Edition source, was not widely
distributed.
Pike himself did not realize that his technique was anything new.
Henry Spencer reimplemented the Eighth Edition library
interface from scratch, but using backtracking,
and
[released his implementation](http://arglist.com/regex/)
into the public domain.
It became very widely used, eventually serving as the basis
for the slow regular expression implementations
mentioned earlier: Perl, PCRE, Python, and so on.
(In his defense,
Spencer knew the routines could be slow,
and he didn't know that a more efficient algorithm existed.
He even warned in the documentation,
“Many users have found the speed perfectly adequate,
although replacing the insides of egrep with this code
would be a mistake.”)
Pike's regular expression implementation, extended to
support Unicode, was made freely available
with sam in
[late 1992](http://groups.google.com/group/comp.os.research/msg/f1783504a2d18051),
but the particularly efficient
regular expression search algorithm went unnoticed.
The code is now available in many forms: as
[part of sam](http://plan9.bell-labs.com/sources/plan9/sys/src/cmd/sam/),
as
[Plan 9's regular expression library](http://plan9.bell-labs.com/sources/plan9/sys/src/libregexp/),
or
[packaged separately for Unix](https://swtch.com/plan9port/unix/).
Ville Laurikari independently discovered Pike's algorithm
in 1999, developing a theoretical foundation as well
\[ [2](https://swtch.com/~rsc/regexp/regexp1.html#laurikari)\].

Finally, any discussion of regular expressions
would be incomplete without mentioning
Jeffrey Friedl's book
_Mastering Regular Expressions_,
perhaps the most popular reference among today's programmers.
Friedl's book teaches programmers how best to use today's
regular expression implementations, but not how best to implement them.
What little text it devotes to implementation
issues perpetuates the widespread belief that recursive backtracking
is the only way to simulate an NFA.
Friedl makes it clear that he
[neither understands nor respects](http://regex.info/blog/2006-09-15/248)
the underlying theory.

## Summary

Regular expression matching can be simple and fast, using
finite automata-based techniques that have been known for decades.
In contrast, Perl, PCRE, Python, Ruby, Java,
and many other languages
have regular expression implementations based on
recursive backtracking that are simple but can be
excruciatingly slow.
With the exception of backreferences, the features
provided by the slow backtracking implementations
can be provided by the automata-based implementations
at dramatically faster, more consistent speeds.

The next article in this series,
“ [Regular Expression Matching: the Virtual Machine Approach](https://swtch.com/~rsc/regexp/regexp2.html),” discusses NFA-based submatch extraction.
The third article, “ [Regular Expression Matching in the Wild](https://swtch.com/~rsc/regexp/regexp3.html),” examines a production implementation.
The fourth article, “ [Regular Expression Matching with a Trigram Index](https://swtch.com/~rsc/regexp/regexp4.html),” explains how Google Code Search was implemented.

## Acknowledgements

Lee Feigenbaum,
James Grimmelmann,
Alex Healy,
William Josephson,
and
Arnold Robbins
read drafts of this article and made many helpful suggestions.
Rob Pike clarified some of the history surrounding his
regular expression implementation.
Thanks to all.

## References

\[ [1](https://swtch.com/~rsc/regexp/regexp1.html#deutsch-lampson-b)\]
L. Peter Deutsch and Butler Lampson,
“An online editor,”
Communications of the ACM 10(12) (December 1967), pp. 793–799.
[_http://doi.acm.org/10.1145/363848.363863_](http://doi.acm.org/10.1145/363848.363863)

\[ [2](https://swtch.com/~rsc/regexp/regexp1.html#laurikari-b)\]
Ville Laurikari,
“NFAs with Tagged Transitions,
their Conversion to Deterministic Automata
and
Application to Regular Expressions,”
in Proceedings of the Symposium on String Processing and
Information Retrieval, September 2000.
[_http://laurikari.net/ville/spire2000-tnfa.ps_](http://laurikari.net/ville/spire2000-tnfa.ps)

\[ [3](https://swtch.com/~rsc/regexp/regexp1.html#mcilroy-b)\]
M. Douglas McIlroy,
“Enumerating the strings of regular languages,”
Journal of Functional Programming 14 (2004), pp. 503–518.
[_http://www.cs.dartmouth.edu/~doug/nfa.ps.gz_](http://www.cs.dartmouth.edu/~doug/nfa.ps.gz) (preprint)

\[ [4](https://swtch.com/~rsc/regexp/regexp1.html#mcnaughton-yamada-b)\]
R. McNaughton and H. Yamada,
“Regular expressions and state graphs for automata,”
IRE Transactions on Electronic Computers EC-9(1) (March 1960), pp. 39–47.

\[ [5](https://swtch.com/~rsc/regexp/regexp1.html#pierce-b)\]
Paul Pierce,
“CTSS source listings.”
[_http://www.piercefuller.com/library/ctss.html_](http://www.piercefuller.com/library/ctss.html)
(Thompson's QED is in the file
`com5`
in the source listings archive and is marked as
`0QED`)

\[ [6](https://swtch.com/~rsc/regexp/regexp1.html#pike-b)\]
Rob Pike,
“The text editor sam,”
Software—Practice & Experience 17(11) (November 1987), pp. 813–845.
[_http://plan9.bell-labs.com/sys/doc/sam/sam.html_](http://plan9.bell-labs.com/sys/doc/sam/sam.html)

\[ [7](https://swtch.com/~rsc/regexp/regexp1.html#rabin-scott-b)\]
Michael Rabin and Dana Scott,
“Finite automata and their decision problems,”
IBM Journal of Research and Development 3 (1959), pp. 114–125.
[_http://www.research.ibm.com/journal/rd/032/ibmrd0302C.pdf_](http://www.research.ibm.com/journal/rd/032/ibmrd0302C.pdf)

\[ [8](https://swtch.com/~rsc/regexp/regexp1.html#ritchie-b)\]
Dennis Ritchie,
“An incomplete history of the QED text editor.”
[_http://plan9.bell-labs.com/~dmr/qed.html_](http://plan9.bell-labs.com/~dmr/qed.html)

\[ [9](https://swtch.com/~rsc/regexp/regexp1.html#thompson-b)\]
Ken Thompson,
“Regular expression search algorithm,”
Communications of the ACM 11(6) (June 1968), pp. 419–422.
[_http://doi.acm.org/10.1145/363347.363387_](http://doi.acm.org/10.1145/363347.363387)
([PDF](http://www.cs.chalmers.se/~coquand/AUTOMATA/thompson.pdf))

\[ [10](https://swtch.com/~rsc/regexp/regexp1.html#vanvleck-b)\]
Tom Van Vleck,
“The IBM 7094 and CTSS.”
[_http://www.multicians.org/thvv/7094.html_](http://www.multicians.org/thvv/7094.html)

Discussion on [reddit](http://programming.reddit.com/info/10c60/comments) and [perlmonks](http://perlmonks.org/?node_id=597262) and
[LtU](http://lambda-the-ultimate.org/node/2064)

Copyright © 2007 Russ Cox. All Rights Reserved.

[https://swtch.com/~rsc/regexp/](https://swtch.com/~rsc/regexp/)

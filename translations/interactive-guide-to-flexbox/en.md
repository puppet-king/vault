---
title: "An Interactive Guide to Flexbox in CSS (English Original)"
date: 2026-12-21
category: 译文
tags:
  - JoshWComeau
  - CSS
  - Flexbox
  - English
description: "Original English archive of Josh W. Comeau's An Interactive Guide to Flexbox in CSS."
---

# An Interactive Guide to Flexbox in CSS

> Source: [Josh W. Comeau](https://www.joshwcomeau.com/css/interactive-guide-to-flexbox/) · Author: Josh W. Comeau · [返回中文精译版](./)

Flexbox is a remarkably powerful layout mode. When we _truly_ understand how it works, we can build dynamic layouts that respond automatically, rearranging themselves as-needed.

This demo is heavily inspired by Adam Argyle’s incredible [“4 layouts for the price of 1”](https://codepen.io/argyleink/pen/LYEegOO) codepen. _It uses no media/container queries._ Instead of setting arbitrary breakpoints, it uses _fluid principles_ to create a layout that flows seamlessly.

```css
form {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 16px;
}
.name {
  flex-grow: 1;
  flex-basis: 160px;
}
.email {
  flex-grow: 3;
  flex-basis: 200px;
}
button {
  flex-grow: 1;
  flex-basis: 80px;
}
```

I remember running into demos like this and being completely baffled. I knew the basics of Flexbox, but this seemed like absolute wizardry!

**In this blog post, I want to refine your mental model for Flexbox.** We'll build an intuition for how the Flexbox algorithm works, by learning about each of these properties. Whether you're a CSS beginner, or you've been using Flexbox for years, I bet you'll learn quite a bit!

## Introduction to Flexbox

CSS is comprised of many different layout algorithms, known officially as “layout modes”. Each layout mode is its own little sub-language within CSS. The default layout mode is _Flow layout_, but we can opt in to Flexbox by changing the `display` property on the parent container.

When we flip `display` to `flex`, we create a “flex formatting context”. This means that, by default, all children will be positioned according to the Flexbox layout algorithm.

**Each layout algorithm is designed to solve a specific problem.** The default “Flow” layout is meant to create digital documents; it's essentially the _Microsoft Word_ layout algorithm. Headings and paragraphs stack vertically as blocks, while things like text, links, and images sit inconspicuously within these blocks.

**So, what problem does Flexbox solve?** Flexbox is all about arranging a group of items in a row or column, and giving us a _ridiculous_ amount of control over the distribution and alignment of those items. As the name suggests, Flexbox is all about _flexibility_. We can control whether items grow or shrink, how the extra space is distributed, and more.

## Flex direction

As mentioned, Flexbox is all about controlling the distribution of elements in a row or column. By default, items will stack side-by-side in a row, but we can flip to a column with the `flex-direction` property.

With `flex-direction: row`, the _primary axis_ runs horizontally, from left to right. When we flip to `flex-direction: column`, the primary axis runs vertically, from top to bottom.

**In Flexbox, everything is based on the primary axis.** The algorithm doesn't care about vertical/horizontal, or even rows/columns. All of the rules are structured around this primary axis, and the _cross axis_ that runs perpendicularly.

The children will be positioned by default according to the following 2 rules:

1. **Primary axis:** Children will be bunched up at the _start_ of the container.
2. **Cross axis:** Children will stretch out to fill the entire container.

![Flex Row](/images/interactive-guide-to-flexbox/flex-row.svg)
![Flex Column](/images/interactive-guide-to-flexbox/flex-column.svg)

## Alignment

We can change how children are distributed along the primary axis using the `justify-content` property. When it comes to the primary axis, we don't generally think in terms of aligning a single child. Instead, it's all about the _distribution of the group._

We can bunch all the items up in a particular spot (with `flex-start`, `center`, and `flex-end`), or we can spread them apart (with `space-between`, `space-around`, and `space-evenly`).

**For the cross axis, things are a bit different.** We use the `align-items` property. Unlike `justify-content` and `align-items`, `align-self` is applied to the _child element_, not the container. It allows us to change the alignment of a specific child along the cross axis. `align-items` is _syntactic sugar_, a convenient shorthand that automatically sets the alignment on all the children at once.

There is no `justify-self`. To understand why not, we need to dig deeper into the Flexbox algorithm.

### Content vs. items

In Flexbox, items are distributed along the primary axis. By default, they're nicely lined up, side-by-side. I can draw a straight horizontal line that skewers _all_ of the children, like a souvlaki / kebab:

![Illustration of a kebab: 3 pieces of meat horizontally skewered on a wooden stick. The stick is labeled 'Primary axis'](/images/interactive-guide-to-flexbox/souvlaki-labeled.webp)

The cross axis is different, though. A straight vertical line will only ever intersect _one_ of the children. It's less like a kebab, and more like a group of cocktail wieners:

![3 separate cocktail wieners, each with their own toothpick skewering them vertically. The toothpicks are labeled 'cross axis'](/images/interactive-guide-to-flexbox/bunched-wieners-fixed-outline.webp)

With the cocktail wieners, each item can move along its stick _without interfering_ with any of the other items. By contrast, with our primary axis skewering each sibling, a single item _can’t_ move along its stick without bumping into its siblings!

**This is the fundamental difference between the primary/cross axis.** When we're talking about alignment in the _cross_ axis, each item can do whatever it wants. In the _primary_ axis, though, we can only think about how to distribute the _group_.

- `justify` — to position something along the _primary axis_.
- `align` — to position something along the _cross axis_.
- `content` — a group of “stuff” that can be distributed.
- `items` — single items that can be positioned individually.

## Hypothetical size

In Flow layout, `width` is a _hard constraint_. When we set `width: 2000px`, we'll get a 2000-pixel wide element. In a Flexbox row, however, the `width` property is more of a suggestion than a hard constraint.

The specification has a name for this: the _hypothetical size_. It's the size an element _would_ be, in a perfect utopian world, with nothing getting in the way. When the parent doesn't have room, the child's size is reduced so that it fits.

## Growing and shrinking

### flex-basis

**To put it simply:** In a Flexbox row, `flex-basis` does the same thing as `width`. In a Flexbox column, `flex-basis` does the same thing as `height`. It allows us to set the _hypothetical size_ of an element in the primary-axis direction, regardless of whether that's horizontal or vertical.

### flex-grow

The default value for `flex-grow` is 0, which means that growing is opt-in. If _multiple_ children set `flex-grow`, the extra space is divided proportionally between children based on their `flex-grow` value.

### flex-shrink

Suppose we have two children, each with a hypothetical size of 250px, inside a 400px container. We have a deficit of 100px. **The `flex-shrink` property lets us decide how that balance is paid.**

- `flex-grow` controls how the _extra space is distributed_ when the items are smaller than their container.
- `flex-shrink` controls how _space is removed_ when the items are bigger than their container.

Only _one_ of these properties can be active at once.

### Preventing shrinking

When we set `flex-shrink: 0`, we essentially “opt out” of the shrinking process altogether. The Flexbox algorithm will treat `flex-basis` (or `width`) as a hard minimum limit—useful for SVG icons and shapes that shouldn't squash.

## The minimum size gotcha

In addition to the _hypothetical_ size, there's another important size that the Flexbox algorithm cares about: _the minimum size_. The Flexbox algorithm refuses to shrink a child below its minimum size. The content will overflow rather than shrink further, _no matter how high we crank `flex-shrink`!_

Text inputs have a default minimum size of 170px–200px, and for text containers, the minimum width is the length of the _longest unbreakable string of characters_.

**The fix:** By setting `min-width: 0px` directly on the Flexbox child (or `min-height: 0px` in a column), we overwrite the built-in minimum width so the element can shrink as much as necessary.

## Gaps and Auto margins

`gap` allows us to create space _in-between_ each Flexbox child, supported across all modern browsers since early 2021.

**Auto margins will gobble up the extra space, and apply it to the element's margin.** It gives us precise control over where to distribute the extra space:

```css
ul {
  display: flex;
  gap: 12px;
}
li.logo {
  margin-right: auto;
}
```

![Auto margin in DevTools](/images/interactive-guide-to-flexbox/margin.webp)

## Wrapping

When we set `flex-wrap: wrap`, **items won't shrink below their hypothetical size** when wrapping onto the next row/column is an option. Effectively, **each row acts as its own mini flex container.**

![Two kebabs, each with two pieces of chicken](/images/interactive-guide-to-flexbox/multiple-souvlaki.webp)

- `flex-wrap: wrap` gives us multiple rows of stuff.
- Within each row, `align-items` lets us slide each individual child up or down.
- Zooming out, the cross axis now intersects multiple rows, so we distribute the rows _as a group_ with **`align-content`**.

## You made it!

**CSS is actually a deeply robust and consistent language.** The problem is that most of our mental models are incomplete and inaccurate. When we take the time to build a proper intuition for the language, things start to click, and CSS becomes an _absolute joy to use_.

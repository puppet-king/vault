---
title: 显而易见的设计永远会赢
date: 2026-12-23
category: 译文
tags:
  - LukeWroblewski
  - 译文
  - 交互设计
  - 移动端UX
  - 产品设计
description: 移动端设计先驱 Luke Wroblewski 的经典 UX 短文：通过 Polar、Zeebox、Facebook 与 Redbooth 四个真实改版数据对比，揭示「眼不见，心不念」的交互铁律：把核心功能藏进汉堡菜单只会让活跃度暴跌，显而易见的底部标签栏永远更胜一筹。
---

# 显而易见的设计永远会赢

> 原文：[Obvious Always Wins](https://www.lukew.com/ff/1945/obvious-always-wins) · 作者：Luke Wroblewski（2015 年 2 月）

![显而易见的设计永远会赢插画](/images/obvious-always-wins/cover.webp)

在做移动端界面设计（尤其是小屏幕）时，人总忍不住想靠折叠菜单来「简化」画面。可一旦把应用里的核心模块藏进这类菜单后面，使用率往往会大受打击。

## 眼不见，心不念（Out of Sight, Out of Mind）

为了在视觉上简化 [Polar 应用的设计](https://www.lukew.com/ff/1919/mobile-multi-device-design-lessons-learned)，我们当年把顶部的分段切换栏（Segmented Control）改成了折叠切换菜单（Toggle Menu）。折叠菜单看起来确实「更清爽」了，可改完之后，用户活跃度断崖式暴跌。原因很简单：应用里几个主要板块被藏进了折叠菜单后面，用户干脆不再在它们之间切换了。

![Polar 应用菜单改版前后数据对比：隐藏导航后活跃度大幅下滑](/images/obvious-always-wins/outofsight3.webp)

Zeebox 应用也遭遇了同样的命运。他们原本用一排直观的标签页（Tab Row）在核心板块间导航，后来改成了侧滑抽屉菜单（Navigation Drawer）。重要功能一下子从眼前消失，也随之从用户心里消失，结果 [用户活跃度急剧下滑](http://thenextweb.com/dd/2014/04/08/ux-designers-side-drawer-navigation-costing-half-user-engagement/)。

![Zeebox 菜单改版前后对比：从标签栏改为侧边抽屉导致互动骤降](/images/obvious-always-wins/outofsight2.webp)

## 眼中可见，心中常在（In Sight, In Mind）

反过来，只要把应用的关键部分直接亮在台面上，使用率就会立刻抬升。[Facebook 的实战数据发现](https://techcrunch.com/2013/09/18/facebooks-new-mobile-test-framework-births-bottom-tab-bar-navigation-redesign-for-ios-5-6-7/)，当他们把 iOS 客户端里的「汉堡菜单（Hamburger Menu）」换回底部标签栏（Bottom Tab Bar）后，互动率明显上涨，好几项其他核心指标也跟着一同走高。

![Facebook iOS 客户端改版前后对比：放弃汉堡菜单改用底部标签栏后各项指标全面提升](/images/obvious-always-wins/outofsight4.webp)

无独有偶，Redbooth 把汉堡菜单换成底部标签栏之后，[会话次数与活跃用户数同样显著增长](https://redbooth.com/blog/hamburger-menu-iphone-app?utm_campaign=iOS_Dev_Weekly_Issue_181&utm_medium=email&utm_source=iOS%2BDev%2BWeekly)。原本藏在角落里的功能，终于站到了屏幕最显眼的位置。

![Redbooth 改版前后对比：改用底部标签栏后用户使用频次与留存显著上升](/images/obvious-always-wins/outofsight1.webp)

## 到底什么重要到必须「直接可见」？

手机屏幕空间寸土寸金，不可能把所有东西都摊在眼前。这正是 [移动端设计](https://www.lukew.com/ff/1936/video-mobile-navigation-conversion-input-more) 真正棘手的地方。桌面端屏幕够大，容得下我们把几乎每个功能都塞进画面；可在移动端，你被迫做出取舍：**到底哪些东西重要到必须直接摆在屏幕上？**

要答好这个问题，你必须真正吃透什么对用户最重要、什么对业务最重要。换句话说，这正是好设计该干的活。

# 0003. A list that has no life of its own stays in its row

**Date:** 2026-12-29
**Status:** Accepted

## Decision

What is only ever read and written together is one row. The foods of a recipe, the lines of a supplement's label and the
last searches are lists in the row they belong to. Two kinds of one thing are one table with a word for the kind: a saved
meal is a recipe that is logged food by food, and the weight is a body reading like the waist.

A thing gets its own table when it is asked for alone, belongs to someone else than its parent, or has to outlive it. So the
plan of a supplement stays apart from the product, and an entry of the diary keeps its own copy of the food.

Every table that holds something of a person says whose it is, although there is one person today.

## Why

The app had 22 tables for six things, and each showed twice: in joins, and in a library that asked which drawer something
lies in. The other choice, whole days or a whole profile as one document, was dropped: totals over months, limits per value
and a second profile need rows.

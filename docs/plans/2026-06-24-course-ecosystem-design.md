# Course Questions Ecosystem Design

## Goal

Rebuild the app from a single-course quiz tool into a Hebrew-first mobile PWA for public course question banks. Every user must authenticate before using the app. Questions may be Hebrew or English, depending on the course creator.

## Core Model

A course is a creator-owned instance with a name, global major text, university text, study year, optional simulation question count, invite token, aggregate stats, and soft-delete fields. Duplicate courses are allowed even when the name, major, and university match.

Course display names use this format:

```txt
מבוא לפסיכולוגיה - פסיכולוגיה אוניברסיטת תל אביב
```

All questions, members, reactions, and permissions are scoped to a course.

## Access Model

All reads and writes require Firebase Auth. Anyone signed in can browse public courses and answer visible questions. Course creators can manage their own course. Users who join through `/i/[token]` are subscribed to the course and receive question creation permission for that course. Regenerating an invite link revokes the previous token.

Creators can hide any question in their course and see heart/flag counts. Deleting a course is a soft delete that hides the course and its questions.

## Product Screens

The main shell uses a bottom mobile navigation: Gallery, My Courses, Stats, Profile.

Gallery shows a course catalog and a large search bar. MVP search uses Firestore-friendly normalized tokens for course name, major, university, and question/answer text. Question text hits appear below course hits and open a course quiz around that context.

My Courses shows colorful cards for courses the user created, joined, answered, or contributed to.

Course pages show the course title, chips, quick stats, creator/member actions, and two game modes: Classic and Simulation.

## Quiz Behavior

Classic shows immediate feedback. Simulation keeps the current batch-style flow and saves answers as the user goes. The simulation size comes from the course setting and defaults to 10.

Questions track aggregate answer counts and correct counts. A question is marked hard below 50% success. At 90%+ success, the UI shows that most users answered correctly.

Users can either heart or flag a question, not both. Three unique flags auto-hide a question. Hearts boost the question queue. Correct answers make a question less frequent for that user; wrong answers make it return sooner.

## Teach Me

After an answer is shown, the UI presents a Gemini action. Clicking it copies a prompt containing course context, question text, options, and the correct answer, then animates the label to tell the user to paste it in Gemini.

## Delivery Plan

Implement as a clean rewrite on the existing Next.js/Firebase app, aimed at a new Firebase project and domain. No old data migration is required.

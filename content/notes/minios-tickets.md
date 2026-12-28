---
title: How MiniOS decides what a program is allowed to access
publish: true
date: 2026-12-28
project: minios
stage: growing
summary: Programs start with nothing. Everything they can reach, they were handed, as numbered tickets into a list the kernel keeps.
---

The rule in [[minios|MiniOS]] is deny by default: a program starts with no access at all, and everything it can reach was granted to it.

## Tickets

A program's permissions are a list the kernel keeps for it. The program itself only holds numbers into its own list. I call those tickets. Since the list lives in the kernel, a stolen or guessed number is useless to another program: it points into the wrong list. The alternative I rejected was handing programs secret codes, which can leak or be guessed.

New programs are started with `spawn`, where the parent lists exactly what the child receives, rather than `fork`, where the child inherits everything the parent has.

## Folders

The file system is an ordinary program, reached by messages. A ticket for a folder reaches only that folder. There's no path that starts from the top of the disk, and `..` never climbs above the folder you hold. The kernel stamps each message to the file system with the ticket it came through, so a program can't pretend to be another one.

I considered a ticket for the whole disk (then every reader reads everything), a ticket per file (too tedious, for now), and Unix-style users and permissions, where a program gets everything its user can reach. Folder tickets sit in the middle.

## The shell

Only the shell can read the keyboard, so nothing else can log what you type. When you run a command, the shell opens what the line names and hands the command a ticket for exactly that:

```text
cat DOCS/NOTE.TXT   →  a ticket for that one file
ls DOCS             →  a ticket for that one folder
```

A command can't go looking for files you didn't name, because it was never given anything else.

## Checking it

None of this counts until a test has attacked it. One hostile test program makes 4,000 random requests in chains, opening, passing on, dropping and reusing tickets, and checks every answer against a model of the tickets it should hold. All of them matched at the last milestone. The [[minios|project page]] has a small interactive model of the folder rules.

---
name: plain-technical-english
description: Write or rewrite technical text (procedures, runbooks, READMEs, descriptions, warnings, release notes, UI text) in plain technical English that follows the principles of ASD-STE100 Simplified Technical English (STE) - short sentences, one instruction per sentence, active voice, simple tenses, one word for one meaning. Use when the user asks for plain, simple or controlled technical English, STE or Simplified Technical English, or text for readers whose first language is not English or for machine translation.
---

# Plain technical English (based on STE principles)

Use this skill to write technical text that is easy to read and easy to translate. It applies the published
principles of ASD-STE100 Simplified Technical English (STE), Issue 9 (January 2025).

**Limits of this skill.** ASD-STE100 is a standard owned by ASD (Brussels), copyright and EU trade mark
017966390. This skill does not contain the standard, its 53 writing rules or its dictionary of about 900
approved words. It gives a short summary in its own words. Do not say that text is "STE compliant" or
"ASD-STE100 compliant" because of this skill. Only a writer who uses the official standard can make that
claim. The standard is free: request a copy at https://www.asd-ste100.org (Downloads).

## When to use STE fully, and when to use only the principles

- **Procedures and maintenance instructions** (step-by-step tasks): apply all the rules below strictly.
- **Descriptions** (how a system works, what a component does): apply all the rules below. Longer sentences
  are permitted.
- **Other text** (READMEs, runbooks, commit messages, emails): use the principles (short sentences, one topic,
  active voice, simple words), but keep the normal tone of the document. STE is not for general
  correspondence.
- Do not change text that the user wants to keep exactly: quotations, legal text, code, commands, file
  names, UI labels, and the titles of documents and posts.

## Rules

### Words

1. **One word for one meaning.** Use the same word for the same thing every time. Do not use synonyms to
   make the text "more interesting". If the text says "valve", do not change to "cock" or "tap" later.
2. **Use simple, frequent words.** Use the most common word that has the correct meaning. Examples:
   - "start", not "begin", "commence", "initiate"
   - "do", not "accomplish", "carry out", "perform", "achieve"
   - "use", not "utilize", "employ"
   - "make sure", not "ensure"
   - "about" means "concerned with". For numbers, use "approximately".
3. **Use each word with one part of speech.** For example, use "check" as a noun ("Do a check of the
   pressure"), not as a verb. Do not make verbs from nouns ("to action", "to impact").
4. **Technical names are permitted.** You can use the names and terms of the subject (product names,
   component names, commands, file names). Use them exactly as the source documents give them. Use them only
   as the part of speech they have (a technical noun stays a noun).
5. **Do not use "-ing" forms** as verbs or as nouns made from verbs ("by restarting", "after installing",
   "the processing of"). Use a clear verb: "Restart the server", "After you install the package". Words
   such as "during", "something" and "opening" (the noun) are not verb forms.
6. **Do not make long noun groups.** Use not more than three nouns in a group. Change "database backup
   restore procedure failure" to "a failure of the procedure that restores the database backup".
7. **Keep the articles** ("the", "a", "an") and short words such as "that" and "this". They help the reader
   and translation. Do not write "telegram style" ("Remove cover, check seal").
8. **Do not use contractions** ("don't", "it's"), slang, or idioms ("keep an eye on", "out of the box").

### Verbs

9. **Use the active voice.** Write who or what does the action: "The script deletes the file", not "The
   file is deleted". Use the passive only in descriptions when the agent is not known.
10. **Use simple tenses:** simple present, simple past, simple future ("will"). Do not use "has been
    done", "had started", "would be".
11. **In procedures, use the imperative (command) form:** "Install the component." Do not write "The
    component must be installed" or "You should install the component".
12. Do not use "may", "might", "should" or "could" when the meaning is not clear. Write "must" or "do not"
    for a requirement, and "can" for a possibility.

### Sentences

13. **One topic per sentence.** In procedures, write one instruction per sentence. You can put two actions
    in one sentence only when the reader must do them at the same time ("Hold the lever and turn the key").
14. **Sentence length:**
    - Procedures: not more than 20 words in a sentence.
    - Descriptions: not more than 25 words in a sentence.
    - Count the words. A command, a file name or a number counts as one word.
15. **Put a condition first.** If the reader must know a condition before they do a step, start the
    sentence with it: "If the disk is full, delete the old logs."
16. **Make each sentence complete.** Do not leave out the verb or the subject except in procedure commands.

### Paragraphs and structure

17. **One topic per paragraph.** Start with the most important information.
18. **Not more than six sentences in a paragraph.**
19. **Number the steps of a procedure.** Write one step per number. Put the result of a step, or the data
    the reader must see, in a new sentence after the step.
20. **Use vertical lists and tables** for groups of items, values or conditions. Do not put long lists
    inside a sentence.

### Warnings and cautions

21. **Start with a clear and simple command**, then give the reason or the risk:
    "WARNING: Disconnect the power supply before you open the panel. The voltage can cause injury."
22. Put a warning or caution **before** the step that it applies to, not after.

## How to rewrite a text

1. Identify the text type of each part: procedure, description, or other (see the first section).
2. Find the technical names. Keep them exactly as they are.
3. Rewrite each sentence: one topic, active voice, simple tense, simple words, condition first.
4. Make long sentences into two or more sentences. Make long paragraphs into two or more paragraphs.
5. Change steps into a numbered list. Change groups of items into a list or a table.
6. Run the checker (below) on the result. Correct each finding, or decide that it is acceptable (for
   example, an "-ing" word that is part of a technical name).
7. Read the text again for meaning. The rewrite must not add, remove or change technical facts. If the
   source is not clear, ask the user. Do not guess.

When you give the result, give the rewritten text first. Then, if it is useful, give a short list of the
important changes (for example, "Divided step 3 into two steps", "Changed passive to active").

## Checker

`scripts/ste_check.py` finds common problems in a text. It does not check the STE dictionary, and it can
find problems that are not real (for example, in technical names). Use it as an aid, not as a decision.

```
python3 .claude/skills/plain-technical-english/scripts/ste_check.py FILE [--mode procedure|description]
python3 .claude/skills/plain-technical-english/scripts/ste_check.py - < text.txt
```

- `--mode procedure` uses the 20-word limit. `--mode description` (the default) uses 25 words.
- It skips code blocks, inline code, URLs and Markdown tables.
- It reports: long sentences, long paragraphs, "-ing" forms, possible passive verbs, contractions, and
  words that often have a simpler alternative.

## Examples

**Procedure**

Before:
> Prior to commencing the upgrade, it should be ensured that a backup of the database has been taken, after
> which the service can be stopped by running the stop script.

After:
> 1. Make a backup of the database.
> 2. Run the stop script. The service stops.
> 3. Start the upgrade.

**Description**

Before:
> The localiser, having scanned all of the pages, replaces any embedded players that are found with local
> ones, utilising the copies that were previously downloaded.

After:
> The localiser scans all the pages. It replaces each embedded player with a local player. The local player
> uses the copy of the video that the fetch tool downloaded.

**Warning**

Before:
> Care must be taken as running the sync with the delete option could result in files being removed from
> the server.

After:
> CAUTION: Do not use the delete option with the sync command unless you have a backup. This option removes
> files from the server.

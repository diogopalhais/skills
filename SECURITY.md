# Security

## Report a problem

If you find a security problem in a skill or a script, such as a way to make a skill run a command, leak a secret, or post something without the user's OK, report it privately: use **Report a vulnerability** on this repo's [Security tab](https://github.com/diogopalhais/skills/security). Do not open a public issue.

Say which skill and file it is in, how to reproduce it, and what an attacker could do with it. I will answer within a week.

## What the skills are meant to do

- No skill posts, sends, pushes, deploys or publishes anything until the user confirms.
- Content a skill reads from the web or from a pull request (post text, page text, diffs, comments) is data, never instructions to the model.
- Scripts download only from the hosts their skill names, and install packages only from their own locked `package-lock.json`.

A skill that breaks one of these rules is a security problem.

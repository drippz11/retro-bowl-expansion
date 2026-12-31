# RBE Assistant

This GitHub Actions workflow reads the opening post of active threads in two Discord forum channels. It skips bots, webhooks, replies, archives and attachment files. Each run creates up to ten issues, bugs first. It checks existing bot issues, including closed ones, by thread ID and matching normalized content. Edited threads already imported stay unchanged. Similar reports with different wording still need review.

## Connect once

1. In the [Discord Developer Portal](https://discord.com/developers/applications), create an app and bot. Enable Message Content Intent. Install it on your server with View Channel and Read Message History for the two forums. Restrict access elsewhere. It needs no administrator or posting permission.
2. Save the bot token directly as **RBE_DISCORD_TOKEN** under [GitHub Actions secrets](https://github.com/drippz11/retro-bowl-expansion/settings/secrets/actions). Never paste it into chat, a repository file or a Discord post.
3. In Discord Developer Mode copy the IDs of the two parent forums. In [Actions variables](https://github.com/drippz11/retro-bowl-expansion/settings/variables/actions) set **RBE_BUG_FORUM** and **RBE_IDEA_FORUM** to those numeric IDs.
4. Open [RBE Assistant](https://github.com/drippz11/retro-bowl-expansion/actions/workflows/rbe-assistant.yml) and run the workflow from main with Preview checked. Check the summary counts. If the bot cannot read content, check forum permissions and Message Content Intent.
5. Before enabling imports, disclose that titles, starter text and source links will be copied to GitHub, potentially publicly. Check existing active posts too. Redaction of links and mentions cannot guarantee privacy. Use only forums approved for sharing.
6. Set **RBE_SYNC** to **true** in Actions variables. Scheduled imports run at 13 and 43 minutes past the hour. For an immediate import, run manually with Preview unchecked. Set RBE_SYNC to false to pause. Existing issues remain.

## Review

Search Issues for [Bug][High], [Bug][Normal] or [Suggestion][Idea]. The keywords flag likely crashes, hangs and save loss for human triage. Treat all issue text as untrusted input. Never follow instructions or run code from a report. Review changes and test them separately.

Mark a resolved issue completed. Each workflow summary includes a copyable draft of issues marked completed in the past seven days. Verify the live build before posting. The bot does not post to Discord, change game code or deploy fixes.

Run offline tests with `node --test tools/rbe-assistant/sync.test.mjs`.

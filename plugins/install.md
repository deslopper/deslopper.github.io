# Install Deslopper in your coding agent

Use the instructions for the client that is running. The public release supports Python 3.11 and 3.12. Use a virtual environment for the installation. Keep the clone at a stable location so the local plugin marketplace stays available.

## Install the shared command

```sh
git clone --branch v0.4.0rc1 --depth 1 https://github.com/deslopper/deslopper.git
python -m pip install "./deslopper[hub]"
```

If the pinned release is already installed, reuse it. Run the following client commands from the parent directory of the clone.

## Codex

```sh
codex plugin marketplace add ./deslopper/plugins/native
codex plugin add deslopper@deslopper-tools
```

## Claude Code

```sh
claude plugin marketplace add ./deslopper/plugins/native
claude plugin install deslopper@deslopper-tools
```

## Antigravity

```sh
agy plugin install ./deslopper/plugins/native
```

## First use

The example uses the academic ML reference. If an existing Deslopper configuration is present, keep its settings. If the user requests their own reference documents, follow the release guide for user or combined calibration. For a new academic ML setup, run the following commands.

```sh
deslopper setup --reference-mode academic_ml
deslopper fetch corpus --repo Deslopper/deslopper-corpus --revision ac1c701c31c09d534d01c42c498cd41035136416
deslopper fetch evidence --repo Deslopper/deslopper-corpus --revision ac1c701c31c09d534d01c42c498cd41035136416
```

From the writing project, retrieve a real reference passage. Show the passage, its paper identifier and its source attribution from the downloaded corpus. Choose a new output filename if example.json already exists.

```sh
deslopper retrieve "prediction error" --role comparison --limit 1 --out example.json
```

## Whole-document revision

Start a new client session so it loads the plugin. Install the analysis dependencies in the same environment with `python -m pip install "./deslopper[analysis,hub]"` from the parent of the clone. Follow the release model setup and run `deslopper doctor --deep` to identify missing parsers and language resources. Rewriting uses the user’s configured model provider. Ask which provider and model to use if none is configured. The seven local detector models are optional. After model setup and provider configuration, call the installed command from the writing project. Substitute the configured provider and model for PROVIDER and MODEL.

```sh
deslopper rewrite paper.txt --provider PROVIDER --model MODEL --work-dir deslopper-run --output revised-paper.txt --report revision.json
```

The default academic reference is the downloaded SQLite corpus. Reuse a work directory only for the same source. Read the complete source document and write the revision to a new file. The published slop index can also be tried at https://deslopper.github.io/#try.

[Release README](https://github.com/deslopper/deslopper/tree/v0.4.0rc1) · [Runbook](https://github.com/deslopper/deslopper/blob/v0.4.0rc1/RUNBOOK.md) · [Plugin instructions](https://github.com/deslopper/deslopper/blob/v0.4.0rc1/plugins/native/skills/deslopper/SKILL.md)

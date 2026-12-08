# Research

Notebooks and scripts for the Vietnamese spoiler dataset and PhoBERT spoiler classifier.

## Large files never go into Git

Datasets, model weights (`*.pt`, `*.bin`, `*.safetensors`), checkpoints and notebook outputs are
ignored by `.gitignore`. Where they live:

- **Datasets**: team Google Drive folder `StoryVerse/datasets/` (raw + labelled splits), mirrored to a
  private Hugging Face Hub dataset repo for versioning.
- **Model weights**: private Hugging Face Hub model repo; `apps/ai-service` downloads them at startup.
- Git LFS only if a file is unavoidable in the repo (avoid).

Clear notebook outputs before committing (`jupyter nbconvert --clear-output --inplace *.ipynb`).

## Planned layout

```
research/
├── notebooks/   # EDA, labelling, training experiments
├── scripts/     # crawl, clean, split, train, evaluate
└── data/        # local only (gitignored)
```

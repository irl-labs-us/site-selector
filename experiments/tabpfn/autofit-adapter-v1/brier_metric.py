import numpy as np

NAME = "brier_independent_cafe"
GREATER_IS_BETTER = False
DESCRIPTION = (
    "Brier score: mean squared difference between the predicted chance of an "
    "independent cafe (label 1) and the 0/1 label, pooled over all held-out rows. "
    "0 is perfect; always predicting 0.5 scores 0.25."
)


def score(y_true, y_pred, y_proba, y_train=None):
    classes = list(np.unique(np.asarray(y_train if y_train is not None else y_true)))
    p = np.asarray(y_proba, dtype=float)[:, classes.index(1)]
    y = (np.asarray(y_true) == 1).astype(float)
    return float(np.mean((p - y) ** 2))

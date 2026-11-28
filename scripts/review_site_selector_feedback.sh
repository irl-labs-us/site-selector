#!/bin/sh
exec python3 "$(dirname "$0")/build_weekly_feedback_review.py" "$@" \
  --pseudonym-namespace site-selector \
  --extra-forbidden-fragment sales \
  --extra-forbidden-fragment revenue \
  --extra-forbidden-fragment transaction \
  --extra-forbidden-fragment pos_data \
  --extra-forbidden-fragment lease_term \
  --extra-forbidden-fragment rent_quote \
  --extra-forbidden-fragment quoted_rent

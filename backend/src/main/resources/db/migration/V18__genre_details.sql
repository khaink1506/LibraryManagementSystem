ALTER TABLE genres
    ADD COLUMN description VARCHAR(500) NULL,
    -- a lucide icon name chosen in the admin UI, e.g. "book-open"
    ADD COLUMN icon        VARCHAR(40)  NULL,
    -- #RRGGBB
    ADD COLUMN color       VARCHAR(7)   NULL,
    -- inactive genres (and their subtrees) are hidden from the public tree
    ADD COLUMN active      BOOLEAN      NOT NULL DEFAULT TRUE;

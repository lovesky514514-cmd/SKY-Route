# Pages root deployment fix

The previous Pages build served the outdated repository README because only a compressed deployment payload was committed. This change publishes the verified v0.12.1 static application at the root, with .nojekyll, local assets, static public-data adapter, 3196 roster records and source attribution. Public catalog is an offline snapshot; no live crawler run is claimed. GitHub Pages publishing status must be checked independently.

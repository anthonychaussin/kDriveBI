# Fixtures (outils locaux)

Ce dossier contient uniquement des **scripts d’analyse locaux** (`.mjs`).

## Confidentialité

Les exports d’activité kDrive (**`.csv`**) sont des données personnelles.

- Ils **ne doivent jamais** être commités, servis comme assets Angular, ni déployés (Firebase ou autre).
- Placez tout CSV uniquement en local : `fixtures/*.csv` est dans `.gitignore`.
- L’application n’embarque **aucun** chargement d’exemple : import via **Menu → Importer CSV** uniquement (parsing 100 % navigateur).

## Colonnes attendues à l’import

`Date,User,IP,Location,User Agent,Action,Description`

Note : la colonne s’appelle **`User Agent`** (espace), mappée vers `Activity.UserAgent` à l’import.

Descriptions vides dans un export : regroupées sous le libellé `(sans description)` dans « Actions répétées ».

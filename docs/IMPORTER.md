# Question Importer

Η discovery πηγή είναι η επίσημη σελίδα Kurose & Ross: <https://gaia.cs.umass.edu/kurose_ross/wireshark.php>.

Η [online βιβλιοθήκη](https://hua-assess.vercel.app/wireshark-labs) ευρετηριάζει τις 237 αριθμημένες ερωτήσεις από τα 15 εργαστήρια, με την τελευταία έκδοση PDF που είναι διαθέσιμη για κάθε εργαστήριο. Για το ICMP χρησιμοποιείται η έκδοση 8.0. Οι εγγραφές παραπέμπουν στην αντίστοιχη σελίδα του PDF, όπου εμφανίζονται η πλήρης πρωτότυπη εκφώνηση και τα συμφραζόμενά της. Η κοινόχρηστη τάξη μπορεί να τις επιλέξει μαζί με τις δικές της ερωτήσεις. Οι επίσημες εγγραφές βαθμολογούνται χειροκίνητα.

## Εισαγωγή με αρχείο

Η σελίδα δηλώνει ότι τα labs διατίθενται σε Word/PDF, απαιτεί αναφορά προέλευσης και copyright notice και περιορίζει τις λύσεις σε instructors. Για αυτό:

1. Δεν αποθηκεύουμε lab text στο public repository.
2. Ο instructor παρέχει ή επιλέγει νόμιμα αποκτημένο PDF/DOCX.
3. Υπολογίζεται SHA-256 για deduplication/versioning.
4. Candidates διατηρούν ακριβώς source text/numbering/resource references.
5. Αβέβαιη εξαγωγή μένει `review_required`.
6. Μόνο ρητή έγκριση τη μεταφέρει στην Question Bank.
7. Δεν εισάγονται solution manuals.

Το τρέχον endpoint εφαρμόζει type/size validation και review gate. Η πλήρης paragraph/table/image extraction είναι σε εξέλιξη.


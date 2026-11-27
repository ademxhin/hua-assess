# Question Importer

Η discovery πηγή είναι η επίσημη σελίδα Kurose & Ross: <https://gaia.cs.umass.edu/kurose_ross/wireshark.php>.

Η σελίδα δηλώνει ότι τα labs διατίθενται σε Word/PDF, απαιτεί αναφορά προέλευσης και copyright notice και περιορίζει τις λύσεις σε instructors. Για αυτό:

1. Δεν αποθηκεύουμε lab text στο public repository.
2. Ο instructor παρέχει ή επιλέγει νόμιμα αποκτημένο PDF/DOCX.
3. Υπολογίζεται SHA-256 για deduplication/versioning.
4. Candidates διατηρούν ακριβώς source text/numbering/resource references.
5. Αβέβαιη εξαγωγή μένει `review_required`.
6. Μόνο ρητή έγκριση τη μεταφέρει στην Question Bank.
7. Δεν εισάγονται solution manuals.

Το τρέχον endpoint εφαρμόζει type/size validation και review gate. Η πλήρης paragraph/table/image extraction είναι σε εξέλιξη.


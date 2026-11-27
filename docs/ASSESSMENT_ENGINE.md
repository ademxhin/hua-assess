# Generator, parameters και grading

Ο generator φιλτράρει μόνο approved questions, εφαρμόζει chapter/type quotas, αποτυγχάνει με HTTP 422 όταν λείπει υλικό, αποφεύγει duplicates και αποθηκεύει seed για audit/reproduction.

Οι δυναμικές παράμετροι είναι ξεχωριστό configuration και snapshot. Δεν γίνεται string replacement στο original wording. Parameterization ενεργοποιείται μόνο όταν compatible dataset/resource και constraints μπορούν να επαληθευτούν.

Το grading είναι deterministic και versioned. Υποστηρίζονται exact, case-insensitive, integer, numeric tolerance, IP, MAC και controlled full-match regex validators, καθώς και single/multiple choice με προαιρετικό partial credit.


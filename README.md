
---

# 📦 CSV to JSON + Database Import Script

This project reads a CSV file, converts it to JSON, and stores the data in a PostgreSQL database using **Prisma ORM**.
It also calculates and logs the **age group distribution** of users after insertion and measures the **total execution time** for performance benchmarking.

---

## 🚀 Features

* Reads large CSV files efficiently using Node.js streams.
* Converts CSV rows to structured JSON objects.
* Inserts data into the database in **batches** (default: 1000 records per batch) to reduce network overhead.
* Calculates and prints **age group percentage distribution** after import.
* Measures **total execution time** for performance benchmarking.

---

## 🧩 Tech Stack

* **Node.js** (v18+ recommended)
* **Prisma ORM**
* **PostgreSQL**
* **dotenv** for environment configuration

---

## ⚙️ Setup Instructions

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/gaurav-foroll/csv_to_json.git
cd csv_to_json
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Configure Environment

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/yourdb"
CSV_PATH="../data/temp.csv"
```

Make sure your database and Prisma schema are set up correctly:

```bash
npx prisma migrate dev
npx prisma generate
```

### 4️⃣ Run the Script

```bash
cd src 
node index.js
```

---

## 🧱 Prisma Schema

Below is the `prisma/schema.prisma` configuration used in this project:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id              BigInt  @id @default(autoincrement())
  name            String  @default("") @db.VarChar
  age             Int
  address         Json?
  additional_info Json?
}
```

---

## 📊 Sample Performance Results

| Number of Records | Total Execution Time |
| ----------------- | -------------------- |
| 100,000           | 5089.60 ms (~5.1s)   |
| 50,000            | 2536.52 ms (~2.5s)   |

> ⚡ Performance may vary depending on your hardware, database speed, and batch size.

---

## 📂 Output

* **JSON File**: Stored at `../data/output.json`
* **Database Table**: Populated via `prisma.user.createMany()`
* **Console Output**:

  * Execution time
  * Age group distribution example:

    ```
    Age-Group % Distribution:
        < 20     : 14.01%
        20 to 40 : 28.28%
        40 to 60 : 28.02%
        > 60     : 29.68%
    ```

---

## 🧠 Code Overview

* `csvToJson()`
  Reads the CSV, converts it to JSON, writes to file, and batches inserts into the database.
* `calculateAgeDist()`
  Computes and displays user age distribution after data insertion.
* Performance timing is measured using Node.js `performance.now()`.

---

## 🧩 Example CSV Format

Here’s an example of the expected CSV structure:

```csv
name.firstName,name.lastName,age,gender,address.line1,address.line2,address.city,address.state
John,Doe,28,Male,123 Main St,,New York,NY
Jane,Smith,42,Female,45 Pine Ave,Apt 2,Los Angeles,CA
Robert,Brown,17,Male,78 Elm Rd,,Chicago,IL
```

> The script automatically combines first and last names into a single `name` field and stores address fields as JSON.

---

## 🧹 Notes

* Adjust `batch_size` in the code if you’re working with very large datasets or want to optimize DB insertion performance.
* Ensure your Prisma model matches the structure of the inserted data (`name`, `age`, `address`, `additional_info`).
* Make sure the PostgreSQL database is running before execution.
* JSON output is saved to `../data/output.json` by default.

---

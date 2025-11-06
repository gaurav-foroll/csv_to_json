
import { performance } from 'node:perf_hooks';
import * as readline from 'node:readline/promises';
import { config } from "dotenv";
import { createReadStream, createWriteStream } from "fs";
import { PrismaClient } from '@prisma/client';


config();

// prisma orm to deal with query and connecting postgres
const prisma = new PrismaClient();
const csvPath = process.env.CSV_PATH ?? "../data/temp.csv";
const jsonOutput = "../data/output.json";


async function csvToJson(csvFilePath, jsonFilePath) {

    const stream = createReadStream(csvFilePath); // streams are used to read input instead of loading entire dataset in memory

    // by default the buffer holds 6k kb irrespective of \n or line ends inorder to buffer the stream properly realine is used
    const r1 = readline.createInterface({
        input: stream,
        crlfDelay: Infinity
    });

    let headers

    const batch = []; // this will hold the array of data to be inserted
    const batch_size = 1000; //batches are used to reduce network calls made to the database

    const outputStream = createWriteStream(jsonFilePath);
    // output stream to generate json file while inserting the data in db this ensures that the data is handled in single pass 

    outputStream.write('[\n');

    let isFirst = true;

    for await (const line of r1) {

        if (!headers) {
            headers = line.split(',');
            continue
        }

        const val = line.split(',');

        const obj = {};

        headers.forEach((h, i) => {
            obj[h.trim()] = val[i] ? val[i].trim() : null;
        })

        const name = `${obj["name.firstName"] ?? "Unknown"} ${obj["name.lastName"] ?? "Unknown"}`.trim();
        const age = obj.age ? parseInt(obj.age, 10) : 0;
        const gender = obj.gender?.trim() || "unspecified";

        const address = {
            line1: obj["address.line1"]?.trim() || "",
            line2: obj["address.line2"]?.trim() || "",
            city: obj["address.city"]?.trim() || "",
            state: obj["address.state"]?.trim() || ""
        };

        const additional_info = { gender };

        const user = { name, age, address, additional_info };

        batch.push(user);

        if (!isFirst) outputStream.write(',\n');
        outputStream.write(JSON.stringify(user, null, 4));
        isFirst = false;


        // if batch length exceeds batch size then push the data in db
        if(batch.length>=batch_size){
            await prisma.user.createMany({data:batch});
            batch.length = 0;
        }
        
    }

    // handling last batch of data if it does not exceed batch size 

    if(batch.length> 0 ){
            await prisma.user.createMany({data:batch});
        }

    outputStream.write('\n]');
    outputStream.end();
    await calculateAgeDist();
    console.log('done')

}


// function to calculate age distribution
async function calculateAgeDist() {

    const totalUsers = await prisma.user.count();

    if (totalUsers === 0) {
        console.log("No users found in the database.");
        return;
    }

    const ageGroups = [
        { label: "< 20    ", condition: { lt: 20 } },
        { label: "20 to 40", condition: { gte: 20, lt: 40 } },
        { label: "40 to 60", condition: { gte: 40, lt: 60 } },
        { label: "> 60    ", condition: { gte: 60 } }
    ];

    console.log("\nAge-Group % Distribution:");

    for (const group of ageGroups) {
        const count = await prisma.user.count({ where: { age: group.condition } });
        const percentage = ((count / totalUsers) * 100).toFixed(2);
        console.log(`${group.label} : ${percentage}%`);
    }
}


// to measure total time taken by program
const start = performance.now();

csvToJson(csvPath, jsonOutput)
  .then(async () => {
    const end = performance.now();
    console.log(`Total Execution Time: ${(end - start).toFixed(2)} ms`);
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    const end = performance.now();
    console.error("Error:", err);
    console.log(`Total Execution Time (failed): ${(end - start).toFixed(2)} ms`);
    await prisma.$disconnect();
    process.exit(1);
  });
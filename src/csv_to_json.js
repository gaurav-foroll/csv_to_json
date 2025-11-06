

import * as readline from 'node:readline/promises';
import { config } from "dotenv";
import { createReadStream, createWriteStream } from "fs";
import { PrismaClient } from '@prisma/client';


config();

const prisma = new PrismaClient();
const csvPath = process.env.CSV_PATH ?? "../data/temp.csv";
const jsonOutput = "../data/output.json";


async function csvToJson(csvFilePath, jsonFilePath) {

    const stream = createReadStream(csvFilePath);
    const r1 = readline.createInterface({
        input: stream,
        crlfDelay: Infinity
    });

    let headers

    const batch = [];
    const batch_size = 1000; //batches are used to reduce network calls made to the database

    const outputStream = createWriteStream(jsonFilePath);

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


        if(batch.length>=batch_size){
            await prisma.user.createMany({data:batch});
            batch.length = 0;
        }
        
    }

    if(batch.length> 0 ){
            await prisma.user.createMany({data:batch});
        }

    outputStream.write('\n]');
    outputStream.end();
    await calculateAgeDist();
    console.log('done')

}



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



csvToJson(csvPath, jsonOutput)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error("Error:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
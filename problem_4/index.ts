// Implementation A: Mathematical Formula
// Time Complexity: O(1) - constant time calculation
function sum_to_n_a(n: number): number {
    return (n * (n + 1)) / 2;
}

// Implementation B: Iterative Loop
// Time Complexity: O(n) - loops through n iterations
function sum_to_n_b(n: number): number {
    let sum = 0;
    for (let i = 1; i <= n; i++) {
        sum += i;
    }
    return sum;
}

// Implementation C: While Loop
// Time Complexity: O(n)
function sum_to_n_c(n: number): number {
    let sum = 0;
    let i = 1;
    while (i <= n) {
        sum += i;
        i++;
    }
    return sum;
}

// Implementation D: Recursive
// Time Complexity: O(n) - recursive calls
function sum_to_n_d(n: number): number {
       if (n <= 1) {
        return n;
    }
    return n + sum_to_n_d(n - 1);
}

function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('Usage: ts-node index.ts <number>');
        console.log('Example: ts-node index.ts 5');
        return
    }
    
    const n = parseInt(args[0]);
    
    if (isNaN(n) || n < 0) {
        console.log('Please provide a valid non-negative integer');
        return
    }
    
    console.log(`Calculating sum from 1 to ${n}:`);
    console.log(`sum_to_n_a (math-formula): ${sum_to_n_a(n)}`);
    console.log(`sum_to_n_b (iterative): ${sum_to_n_b(n)}`);
    console.log(`sum_to_n_c (while-loop): ${sum_to_n_c(n)}`);
    console.log(`sum_to_n_d (recursive): ${sum_to_n_d(n)}`);
}

main();

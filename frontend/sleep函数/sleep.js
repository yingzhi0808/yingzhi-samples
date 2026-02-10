function sleep(wait) {
  const start = new Date().getTime();
  while (true) {
    if (new Date().getTime() - start >= wait) {
      return;
    }
  }
}

console.log("111");
sleep(2000);
console.log("222");

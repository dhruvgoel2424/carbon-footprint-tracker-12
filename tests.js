function calculateCarbon(carKm) {
  return carKm * 0.21 * 30
}

function runTests() {
  const result = calculateCarbon(10)

  if (result !== 63) {
    throw new Error("Test Failed")
  }

  console.log("All tests passed")
}

runTests()
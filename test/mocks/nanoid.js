// CJS stand-in for the ESM-only `nanoid` package (v5).
// next/jest always leaves `/node_modules/` untransformed, so Jest cannot parse
// the real ESM sources. The app only uses `nanoid()`, which this shim mirrors
// using node's crypto RNG. Mapped in via jest.config.js moduleNameMapper.
const { randomBytes } = require('crypto')

const urlAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

const nanoid = (size = 21) => {
  const bytes = randomBytes(size)
  let id = ''
  while (size-- > 0) {
    id += urlAlphabet[bytes[size] % urlAlphabet.length]
  }
  return id
}

const customAlphabet = (alphabet, size = 21) => {
  return () => {
    const bytes = randomBytes(size)
    let id = ''
    for (let i = 0; i < size; i++) {
      id += alphabet[bytes[i] % alphabet.length]
    }
    return id
  }
}

module.exports = { nanoid, customAlphabet, urlAlphabet }

module.exports = {
    testEnvironment: 'jsdom',
    roots: ['<rootDir>/src'],
    transform: {
        '^.+\\.js$': 'babel-jest'
    },
    clearMocks: true
};

module.exports = {
    rules: {
        // tsc resolves the aliased and undeclared packages
        'import/no-unresolved': 'off',
        'import/no-extraneous-dependencies': 'off',

        '@typescript-eslint/no-unused-vars': ['warn', { ignoreRestSiblings: true }],
        'react/jsx-no-bind': 'error',
        'jsx-a11y/label-has-associated-control': ['error', { assert: 'either' }],

        // Playwright steps run one after another
        'no-await-in-loop': 'off',
        'no-restricted-syntax': 'off',
        '@typescript-eslint/no-non-null-assertion': 'off',
    },
};

import sort from 'eslint-plugin-simple-import-sort'
export default {
  plugins: { 'simple-import-sort': sort },
  rules: {
    'simple-import-sort/exports': 'error',
    'simple-import-sort/imports': [
      'error',
      {
        groups: [
          ['^\\u0000'],
          ['^(?:vue(?:-router)?|pinia|@vue(?:use)?)(?:$|/)'],
          ['^@?\\w'],
          ['^[@#~]/'],
          ['^\\.'],
          ['^.+\\u0000$'],
        ],
      },
    ],
  },
}

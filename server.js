import app from './app.js'

const port = process.env.PORT || 3000

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`)
  console.log(`Swagger UI available at http://localhost:${port}/doc`)
})
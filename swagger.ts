import swaggerJsdoc from "swagger-jsdoc"

const options = {
    definition:{
        openapi:"3.0.0",
        info:{
            title: "Novaxcape",
            version: "1.0.0",
            description: "swagger documentation"
        },
        servers:[
        {

                url:"http://localhost:1111",
                description: 'hosted URL'
        },
        {
            url:"https://instagram-mruw.onrender.com",
            description: "The hosted Route"
        }
        ],
        components:{
        securitySchemes:{
            bearerAuth:{
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT"
            }
        }
    }
    },
    apis: [
      "./docs/user.yaml"
    ]
}

const swagger = swaggerJsdoc(options)

export default swagger

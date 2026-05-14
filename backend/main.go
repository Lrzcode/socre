package main

import (
	"log"
	"os"

	"exam-grader/database"
	"exam-grader/handlers"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// 初始化数据库
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "./exam_grader.json"
	}
	database.InitDB(dbPath)

	// 初始化路由
	r := gin.Default()

	// CORS配置
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	// API路由
	api := r.Group("/api")
	{
		// 试卷管理
		api.POST("/papers", handlers.CreatePaper)
		api.GET("/papers", handlers.GetPapers)
		api.GET("/papers/:paperId", handlers.GetPaper)
		api.PUT("/papers/:paperId", handlers.UpdatePaper)
		api.DELETE("/papers/:paperId", handlers.DeletePaper)
		api.GET("/papers/:paperId/stats", handlers.GetPaperStats)

		// 试卷下的题目
		api.POST("/papers/:paperId/questions", handlers.CreateQuestion)
		api.GET("/papers/:paperId/questions", handlers.GetQuestions)
		api.PUT("/papers/:paperId/questions/:id", handlers.UpdateQuestion)
		api.DELETE("/papers/:paperId/questions/:id", handlers.DeleteQuestion)

		// 考试管理
		api.POST("/exams", handlers.CreateExamSession)
		api.GET("/exams", handlers.GetExamSessions)
		api.GET("/exams/:id", handlers.GetExamSession)

		// 批改
		api.POST("/grade", handlers.GradeExam)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on :%s", port)
	r.Run(":" + port)
}

//服务启动方式
// 后端服务./exam-grader.exe
// 前端服务:npm run dev
//web访问地址:http://localhost:5173

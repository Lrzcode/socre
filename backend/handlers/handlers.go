package handlers

import (
	"net/http"
	"time"

	"exam-grader/database"
	"exam-grader/models"
	"exam-grader/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ------ Paper Handlers ------

func CreatePaper(c *gin.Context) {
	var input struct {
		Name        string `json:"name" binding:"required"`
		ExamType    string `json:"exam_type" binding:"required"`
		Description string `json:"description"`
		Duration    int    `json:"duration"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if input.Duration <= 0 {
		input.Duration = 120
	}

	paper := &models.Paper{
		ID:          uuid.New().String(),
		Name:        input.Name,
		ExamType:    models.ExamType(input.ExamType),
		Description: input.Description,
		Duration:    input.Duration,
		CreatedAt:   time.Now(),
		UpdatedAt:   time.Now(),
	}
	if err := database.CreatePaper(paper); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"data": paper})
}

func GetPapers(c *gin.Context) {
	examType := c.Query("exam_type")
	papers, err := database.GetPapers(examType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": papers})
}

func GetPaper(c *gin.Context) {
	paper, err := database.GetPaper(c.Param("paperId"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "试卷不存在"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": paper})
}

func UpdatePaper(c *gin.Context) {
	var input struct {
		Name        string `json:"name"`
		ExamType    string `json:"exam_type"`
		Description string `json:"description"`
		Duration    int    `json:"duration"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	paper, err := database.GetPaper(c.Param("paperId"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "试卷不存在"})
		return
	}

	if input.Name != "" {
		paper.Name = input.Name
	}
	if input.ExamType != "" {
		paper.ExamType = models.ExamType(input.ExamType)
	}
	paper.Description = input.Description
	if input.Duration > 0 {
		paper.Duration = input.Duration
	}
	paper.UpdatedAt = time.Now()

	if err := database.UpdatePaper(paper); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": paper})
}

func DeletePaper(c *gin.Context) {
	if err := database.DeletePaper(c.Param("paperId")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}

// ------ Question Handlers ------

func CreateQuestion(c *gin.Context) {
	paperID := c.Param("paperId")

	var input struct {
		Type       string           `json:"type" binding:"required"`
		Content    string           `json:"content" binding:"required"`
		Options    []string         `json:"options"`
		Answer     string           `json:"answer"`
		Keywords   []models.Keyword `json:"keywords"`
		Score      float64          `json:"score" binding:"required"`
		OrderIndex int              `json:"order_index"`
		Analysis   string           `json:"analysis"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 获取当前最大序号
	existing, _ := database.GetQuestionsByPaper(paperID)
	orderIdx := input.OrderIndex
	if orderIdx == 0 {
		orderIdx = len(existing) + 1
	}

	q := &models.Question{
		ID:         uuid.New().String(),
		PaperID:    paperID,
		Type:       models.QuestionType(input.Type),
		Content:    input.Content,
		Options:    input.Options,
		Answer:     input.Answer,
		Score:      input.Score,
		OrderIndex: orderIdx,
		Analysis:   input.Analysis,
		CreatedAt:  time.Now(),
	}

	if input.Keywords != nil {
		for i := range input.Keywords {
			input.Keywords[i].ID = uuid.New().String()
		}
		q.Keywords = input.Keywords
	}

	if err := database.CreateQuestion(q); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"data": q})
}

func GetQuestions(c *gin.Context) {
	questions, err := database.GetQuestionsByPaper(c.Param("paperId"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": questions})
}

func UpdateQuestion(c *gin.Context) {
	// 先获取原题目
	questions, err := database.GetQuestionsByPaper(c.Param("paperId"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var q *models.Question
	for i := range questions {
		if questions[i].ID == c.Param("id") {
			q = &questions[i]
			break
		}
	}
	if q == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "题目不存在"})
		return
	}

	var input struct {
		Type       string           `json:"type"`
		Content    string           `json:"content"`
		Options    []string         `json:"options"`
		Answer     string           `json:"answer"`
		Keywords   []models.Keyword `json:"keywords"`
		Score      float64          `json:"score"`
		OrderIndex int              `json:"order_index"`
		Analysis   string           `json:"analysis"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Type != "" {
		q.Type = models.QuestionType(input.Type)
	}
	if input.Content != "" {
		q.Content = input.Content
	}
	q.Options = input.Options
	if input.Answer != "" {
		q.Answer = input.Answer
	}
	q.Score = input.Score
	if input.OrderIndex > 0 {
		q.OrderIndex = input.OrderIndex
	}
	q.Analysis = input.Analysis

	if input.Keywords != nil {
		for i := range input.Keywords {
			if input.Keywords[i].ID == "" {
				input.Keywords[i].ID = uuid.New().String()
			}
		}
		q.Keywords = input.Keywords
	}

	if err := database.UpdateQuestion(q); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": q})
}

func DeleteQuestion(c *gin.Context) {
	if err := database.DeleteQuestion(c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}

// ------ Exam Session Handlers ------

func CreateExamSession(c *gin.Context) {
	var input struct {
		PaperID     string `json:"paper_id" binding:"required"`
		StudentName string `json:"student_name" binding:"required"`
		StudentID   string `json:"student_id"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	session := &models.ExamSession{
		ID:          uuid.New().String(),
		PaperID:     input.PaperID,
		StudentName: input.StudentName,
		StudentID:   input.StudentID,
		Status:      models.ExamStatusPending,
	}
	if err := database.CreateExamSession(session); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"data": session})
}

func GetExamSessions(c *gin.Context) {
	sessions, err := database.GetExamSessions(c.Query("paper_id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": sessions})
}

func GetExamSession(c *gin.Context) {
	session, err := database.GetExamSession(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "考试记录不存在"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": session})
}

// ------ Grading Handler ------

func GradeExam(c *gin.Context) {
	var req models.GradingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result, err := services.Grade(req.SessionID, req.Answers)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": result})
}

// ------ Statistics Handler ------

func GetPaperStats(c *gin.Context) {
	stats, err := database.GetPaperStats(c.Param("paperId"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": stats})
}

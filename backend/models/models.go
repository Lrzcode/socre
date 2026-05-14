package models

import "time"

// ExamType 考试类型
type ExamType string

const (
	ExamTypeProvincial    ExamType = "省考"
	ExamTypeInstitution   ExamType = "事业编"
)

// QuestionType 题型
type QuestionType string

const (
	QuestionTypeSingleChoice QuestionType = "single_choice"  // 单选题
	QuestionTypeMultiChoice  QuestionType = "multi_choice"   // 多选题
	QuestionTypeTrueFalse    QuestionType = "true_false"     // 判断题
	QuestionTypeShortAnswer  QuestionType = "short_answer"   // 简答题
)

// ExamStatus 考试状态
type ExamStatus string

const (
	ExamStatusPending   ExamStatus = "pending"    // 待批改
	ExamStatusGrading   ExamStatus = "grading"    // 批改中
	ExamStatusCompleted ExamStatus = "completed"  // 已完成
)

// Paper 试卷
type Paper struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	ExamType    ExamType  `json:"exam_type"`
	Description string    `json:"description"`
	TotalScore  float64   `json:"total_score"`
	Duration    int       `json:"duration"` // 考试时长(分钟)
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	Questions   []Question `json:"questions,omitempty"`
	QuestionCount int     `json:"question_count,omitempty"`
}

// Question 题目
type Question struct {
	ID          string       `json:"id"`
	PaperID     string       `json:"paper_id"`
	Type        QuestionType `json:"type"`
	Content     string       `json:"content"`
	Options     []string     `json:"options"`     // 选择题选项
	Answer      string       `json:"answer"`      // 标准答案（简答题可为空）
	Keywords    []Keyword    `json:"keywords"`    // 简答题关键词
	Score       float64      `json:"score"`
	OrderIndex  int          `json:"order_index"`
	Analysis    string       `json:"analysis"`    // 题目解析
	CreatedAt   time.Time    `json:"created_at"`
}

// Keyword 简答题评分关键词
type Keyword struct {
	ID         string  `json:"id,omitempty"`
	QuestionID string  `json:"question_id,omitempty"`
	Word       string  `json:"word"`
	Weight     float64 `json:"weight"` // 该关键词的分值权重
}

// ExamSession 考试记录
type ExamSession struct {
	ID          string    `json:"id"`
	PaperID     string    `json:"paper_id"`
	PaperName   string    `json:"paper_name"`
	StudentName string    `json:"student_name"`
	StudentID   string    `json:"student_id"`
	TotalScore  float64   `json:"total_score"`
	Status      ExamStatus `json:"status"`
	StartTime   time.Time `json:"start_time"`
	EndTime     *time.Time `json:"end_time,omitempty"`
	Answers     []Answer  `json:"answers,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
}

// Answer 学生作答
type Answer struct {
	ID            string    `json:"id"`
	SessionID     string    `json:"session_id"`
	QuestionID    string    `json:"question_id"`
	QuestionType  QuestionType `json:"question_type"`
	QuestionContent string  `json:"question_content"`
	StudentAnswer string    `json:"student_answer"`
	StandardAnswer string   `json:"standard_answer"`
	Score         float64   `json:"score"`
	MaxScore      float64   `json:"max_score"`
	IsCorrect     *bool     `json:"is_correct"`     // 客观题对错
	KeywordMatches []KeywordMatch `json:"keyword_matches,omitempty"` // 简答题关键词匹配详情
	GradedAt      *time.Time `json:"graded_at,omitempty"`
}

// KeywordMatch 关键词匹配结果
type KeywordMatch struct {
	Keyword string  `json:"keyword"`
	Weight  float64 `json:"weight"`
	Matched bool    `json:"matched"`
	Score   float64 `json:"score"` // 实际得分
}

// GradingRequest 批改请求
type GradingRequest struct {
	SessionID string           `json:"session_id"`
	Answers   []StudentAnswer  `json:"answers"`
}

// StudentAnswer 学生提交的答案
type StudentAnswer struct {
	QuestionID string `json:"question_id"`
	Answer     string `json:"answer"`
}

// GradingResult 批改结果
type GradingResult struct {
	SessionID   string   `json:"session_id"`
	TotalScore  float64  `json:"total_score"`
	MaxScore    float64  `json:"max_score"`
	CorrectCount int    `json:"correct_count"`
	TotalCount   int    `json:"total_count"`
	Answers     []Answer `json:"answers"`
}

// PaperStats 试卷统计
type PaperStats struct {
	PaperID      string  `json:"paper_id"`
	PaperName    string  `json:"paper_name"`
	TotalExams   int     `json:"total_exams"`
	AvgScore     float64 `json:"avg_score"`
	HighestScore float64 `json:"highest_score"`
	LowestScore  float64 `json:"lowest_score"`
	PassRate     float64 `json:"pass_rate"` // 及格率(>=60%)
}

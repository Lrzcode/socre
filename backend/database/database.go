package database

import (
	"encoding/json"
	"log"
	"os"
	"sync"
	"time"

	"exam-grader/models"

	"github.com/google/uuid"
)

var (
	store *Store
	mu    sync.RWMutex
)

type Store struct {
	Papers       []models.Paper       `json:"papers"`
	Questions    []models.Question    `json:"questions"`
	Keywords     []models.Keyword     `json:"keywords"`
	ExamSessions []models.ExamSession `json:"exam_sessions"`
	Answers      []models.Answer      `json:"answers"`
	filePath     string
}

func InitDB(dbPath string) {
	store = &Store{
		Papers:       []models.Paper{},
		Questions:    []models.Question{},
		Keywords:     []models.Keyword{},
		ExamSessions: []models.ExamSession{},
		Answers:      []models.Answer{},
		filePath:     dbPath,
	}

	if data, err := os.ReadFile(dbPath); err == nil {
		json.Unmarshal(data, store)
	}
	log.Println("Database initialized:", dbPath)
}

func save() {
	data, err := json.MarshalIndent(store, "", "  ")
	if err != nil {
		log.Println("Failed to save database:", err)
		return
	}
	os.WriteFile(store.filePath, data, 0644)
}

// ------ Paper CRUD ------

func CreatePaper(p *models.Paper) error {
	mu.Lock()
	defer mu.Unlock()
	p.ID = uuid.New().String()
	p.TotalScore = 0
	p.CreatedAt = time.Now()
	p.UpdatedAt = time.Now()
	store.Papers = append(store.Papers, *p)
	save()
	return nil
}

func GetPapers(examType string) ([]models.Paper, error) {
	mu.RLock()
	defer mu.RUnlock()
	result := []models.Paper{}
	for _, p := range store.Papers {
		if examType != "" && string(p.ExamType) != examType {
			continue
		}
		p.QuestionCount = 0
		for _, q := range store.Questions {
			if q.PaperID == p.ID {
				p.QuestionCount++
			}
		}
		result = append(result, p)
	}
	return result, nil
}

func GetPaper(id string) (*models.Paper, error) {
	mu.RLock()
	defer mu.RUnlock()
	for i, p := range store.Papers {
		if p.ID == id {
			p.Questions, _ = GetQuestionsByPaper(id)
			p.QuestionCount = len(p.Questions)
			cp := store.Papers[i]
			cp.Questions = p.Questions
			cp.QuestionCount = p.QuestionCount
			return &cp, nil
		}
	}
	return nil, os.ErrNotExist
}

func UpdatePaper(p *models.Paper) error {
	mu.Lock()
	defer mu.Unlock()
	for i := range store.Papers {
		if store.Papers[i].ID == p.ID {
			store.Papers[i].Name = p.Name
			store.Papers[i].ExamType = p.ExamType
			store.Papers[i].Description = p.Description
			store.Papers[i].Duration = p.Duration
			store.Papers[i].UpdatedAt = time.Now()
			save()
			return nil
		}
	}
	return os.ErrNotExist
}

func DeletePaper(id string) error {
	mu.Lock()
	defer mu.Unlock()
	// 删除关联数据
	newQuestions := []models.Question{}
	delQIDs := map[string]bool{}
	for _, q := range store.Questions {
		if q.PaperID == id {
			delQIDs[q.ID] = true
		} else {
			newQuestions = append(newQuestions, q)
		}
	}
	store.Questions = newQuestions

	newKeywords := []models.Keyword{}
	for _, kw := range store.Keywords {
		if !delQIDs[kw.QuestionID] {
			newKeywords = append(newKeywords, kw)
		}
	}
	store.Keywords = newKeywords

	newAnswers := []models.Answer{}
	for _, a := range store.Answers {
		if !delQIDs[a.QuestionID] {
			newAnswers = append(newAnswers, a)
		}
	}
	store.Answers = newAnswers

	newSessions := []models.ExamSession{}
	for _, s := range store.ExamSessions {
		if s.PaperID != id {
			newSessions = append(newSessions, s)
		}
	}
	store.ExamSessions = newSessions

	newPapers := []models.Paper{}
	for _, p := range store.Papers {
		if p.ID != id {
			newPapers = append(newPapers, p)
		}
	}
	store.Papers = newPapers
	save()
	return nil
}

func UpdatePaperTotalScore(paperID string) error {
	mu.Lock()
	defer mu.Unlock()
	var total float64
	for _, q := range store.Questions {
		if q.PaperID == paperID {
			total += q.Score
		}
	}
	for i := range store.Papers {
		if store.Papers[i].ID == paperID {
			store.Papers[i].TotalScore = total
			store.Papers[i].UpdatedAt = time.Now()
		}
	}
	save()
	return nil
}

// ------ Question CRUD ------

func CreateQuestion(q *models.Question) error {
	mu.Lock()
	defer mu.Unlock()
	q.ID = uuid.New().String()
	q.CreatedAt = time.Now()
	store.Questions = append(store.Questions, *q)
	for _, kw := range q.Keywords {
		kw.ID = uuid.New().String()
		kw.QuestionID = q.ID
		store.Keywords = append(store.Keywords, kw)
	}
	save()
	go UpdatePaperTotalScore(q.PaperID)
	return nil
}

func GetQuestionsByPaper(paperID string) ([]models.Question, error) {
	mu.RLock()
	defer mu.RUnlock()
	result := []models.Question{}
	for _, q := range store.Questions {
		if q.PaperID == paperID {
			q.Keywords, _ = GetKeywords(q.ID)
			result = append(result, q)
		}
	}
	return result, nil
}

func UpdateQuestion(q *models.Question) error {
	mu.Lock()
	defer mu.Unlock()
	for i := range store.Questions {
		if store.Questions[i].ID == q.ID {
			store.Questions[i].Type = q.Type
			store.Questions[i].Content = q.Content
			store.Questions[i].Options = q.Options
			store.Questions[i].Answer = q.Answer
			store.Questions[i].Score = q.Score
			store.Questions[i].OrderIndex = q.OrderIndex
			store.Questions[i].Analysis = q.Analysis
			break
		}
	}
	// 更新关键词
	newKeywords := []models.Keyword{}
	for _, kw := range store.Keywords {
		if kw.QuestionID != q.ID {
			newKeywords = append(newKeywords, kw)
		}
	}
	for _, kw := range q.Keywords {
		if kw.ID == "" {
			kw.ID = uuid.New().String()
		}
		kw.QuestionID = q.ID
		newKeywords = append(newKeywords, kw)
	}
	store.Keywords = newKeywords
	save()
	go UpdatePaperTotalScore(q.PaperID)
	return nil
}

func DeleteQuestion(id string) error {
	mu.Lock()
	defer mu.Unlock()
	var paperID string
	newQuestions := []models.Question{}
	for _, q := range store.Questions {
		if q.ID == id {
			paperID = q.PaperID
		} else {
			newQuestions = append(newQuestions, q)
		}
	}
	store.Questions = newQuestions
	// 删除关联关键词
	newKeywords := []models.Keyword{}
	for _, kw := range store.Keywords {
		if kw.QuestionID != id {
			newKeywords = append(newKeywords, kw)
		}
	}
	store.Keywords = newKeywords
	save()
	if paperID != "" {
		go UpdatePaperTotalScore(paperID)
	}
	return nil
}

// ------ Keywords ------

func GetKeywords(questionID string) ([]models.Keyword, error) {
	result := []models.Keyword{}
	for _, kw := range store.Keywords {
		if kw.QuestionID == questionID {
			result = append(result, kw)
		}
	}
	return result, nil
}

// ------ Exam Session ------

func CreateExamSession(s *models.ExamSession) error {
	mu.Lock()
	defer mu.Unlock()
	s.ID = uuid.New().String()
	s.Status = models.ExamStatusPending
	s.TotalScore = 0
	s.StartTime = time.Now()
	s.CreatedAt = time.Now()
	store.ExamSessions = append(store.ExamSessions, *s)
	save()
	return nil
}

func GetExamSessions(paperID string) ([]models.ExamSession, error) {
	mu.RLock()
	defer mu.RUnlock()
	result := []models.ExamSession{}
	for _, s := range store.ExamSessions {
		if paperID != "" && s.PaperID != paperID {
			continue
		}
		// 查找试卷名称
		for _, p := range store.Papers {
			if p.ID == s.PaperID {
				s.PaperName = p.Name
				break
			}
		}
		result = append(result, s)
	}
	return result, nil
}

func GetExamSession(id string) (*models.ExamSession, error) {
	mu.RLock()
	defer mu.RUnlock()
	for _, s := range store.ExamSessions {
		if s.ID == id {
			for _, p := range store.Papers {
				if p.ID == s.PaperID {
					s.PaperName = p.Name
					break
				}
			}
			s.Answers, _ = GetAnswersBySession(id)
			return &s, nil
		}
	}
	return nil, os.ErrNotExist
}

func UpdateExamSessionStatus(id string, status models.ExamStatus, totalScore float64) error {
	mu.Lock()
	defer mu.Unlock()
	now := time.Now()
	for i := range store.ExamSessions {
		if store.ExamSessions[i].ID == id {
			store.ExamSessions[i].Status = status
			store.ExamSessions[i].TotalScore = totalScore
			store.ExamSessions[i].EndTime = &now
			break
		}
	}
	save()
	return nil
}

// ------ Answers ------

func SaveAnswers(answerList []models.Answer) error {
	mu.Lock()
	defer mu.Unlock()
	for _, a := range answerList {
		// 删除已有答案
		newAnswers := []models.Answer{}
		for _, existing := range store.Answers {
			if existing.SessionID != a.SessionID || existing.QuestionID != a.QuestionID {
				newAnswers = append(newAnswers, existing)
			}
		}
		store.Answers = newAnswers
		store.Answers = append(store.Answers, a)
	}
	save()
	return nil
}

func GetAnswersBySession(sessionID string) ([]models.Answer, error) {
	mu.RLock()
	defer mu.RUnlock()
	result := []models.Answer{}
	for _, a := range store.Answers {
		if a.SessionID == sessionID {
			// 获取题目信息
			for _, q := range store.Questions {
				if q.ID == a.QuestionID {
					a.QuestionType = q.Type
					a.QuestionContent = q.Content
					a.StandardAnswer = q.Answer
					a.MaxScore = q.Score
					break
				}
			}
			result = append(result, a)
		}
	}
	return result, nil
}

// ------ Statistics ------

func GetPaperStats(paperID string) (*models.PaperStats, error) {
	mu.RLock()
	defer mu.RUnlock()
	s := &models.PaperStats{PaperID: paperID}
	for _, p := range store.Papers {
		if p.ID == paperID {
			s.PaperName = p.Name
			break
		}
	}

	completedScores := []float64{}
	for _, es := range store.ExamSessions {
		if es.PaperID == paperID && es.Status == models.ExamStatusCompleted {
			s.TotalExams++
			completedScores = append(completedScores, es.TotalScore)
		}
	}

	if s.TotalExams == 0 {
		return s, nil
	}

	var sum float64
	s.LowestScore = completedScores[0]
	for _, score := range completedScores {
		sum += score
		if score > s.HighestScore {
			s.HighestScore = score
		}
		if score < s.LowestScore {
			s.LowestScore = score
		}
	}
	s.AvgScore = sum / float64(s.TotalExams)

	// 及格率
	var fullScore float64
	for _, p := range store.Papers {
		if p.ID == paperID {
			fullScore = p.TotalScore
			break
		}
	}
	if fullScore == 0 {
		fullScore = 100
	}
	passLine := fullScore * 0.6
	passCount := 0
	for _, score := range completedScores {
		if score >= passLine {
			passCount++
		}
	}
	s.PassRate = float64(passCount) / float64(s.TotalExams) * 100
	return s, nil
}

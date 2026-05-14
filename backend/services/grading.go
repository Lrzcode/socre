package services

import (
	"strings"
	"time"

	"exam-grader/database"
	"exam-grader/models"

	"github.com/google/uuid"
)

// Grade 批改整个考试的答卷
func Grade(sessionID string, studentAnswers []models.StudentAnswer) (*models.GradingResult, error) {
	// 获取考试记录和试卷信息
	session, err := database.GetExamSession(sessionID)
	if err != nil {
		return nil, err
	}

	paper, err := database.GetPaper(session.PaperID)
	if err != nil {
		return nil, err
	}

	// 构建答案映射
	answerMap := make(map[string]string)
	for _, sa := range studentAnswers {
		answerMap[sa.QuestionID] = sa.Answer
	}

	var result models.GradingResult
	result.SessionID = sessionID
	result.TotalCount = len(paper.Questions)
	result.Answers = make([]models.Answer, 0, len(paper.Questions))

	for _, q := range paper.Questions {
		studentAnswer := answerMap[q.ID]
		answer := gradeQuestion(q, studentAnswer)
		answer.SessionID = sessionID
		answer.QuestionID = q.ID
		answer.QuestionType = q.Type
		answer.QuestionContent = q.Content
		answer.StandardAnswer = q.Answer
		answer.MaxScore = q.Score
		answer.ID = uuid.New().String()
		result.Answers = append(result.Answers, answer)
	}

	// 保存答案并更新总分
	if err := database.SaveAnswers(result.Answers); err != nil {
		return nil, err
	}

	var totalScore float64
	var correctCount int
	for _, a := range result.Answers {
		totalScore += a.Score
		if a.IsCorrect != nil && *a.IsCorrect {
			correctCount++
		}
	}
	result.TotalScore = totalScore
	result.MaxScore = paper.TotalScore
	result.CorrectCount = correctCount

	database.UpdateExamSessionStatus(sessionID, models.ExamStatusCompleted, totalScore)

	return &result, nil
}

// gradeQuestion 批改单道题
func gradeQuestion(q models.Question, studentAnswer string) models.Answer {
	now := time.Now()
	a := models.Answer{
		GradedAt: &now,
		Score:    0,
	}

	switch q.Type {
	case models.QuestionTypeSingleChoice, models.QuestionTypeTrueFalse:
		correct := normalizeAnswer(studentAnswer) == normalizeAnswer(q.Answer)
		a.IsCorrect = &correct
		if correct {
			a.Score = q.Score
		}

	case models.QuestionTypeMultiChoice:
		correct := checkMultiChoice(q.Answer, studentAnswer)
		a.IsCorrect = &correct
		if correct {
			a.Score = q.Score
		} else {
			// 多选题部分得分：每选对一个选项得部分分
			a.Score = calcMultiChoicePartialScore(q.Answer, studentAnswer, q.Score)
		}

	case models.QuestionTypeShortAnswer:
		matches, score := gradeShortAnswer(q.Keywords, studentAnswer, q.Score)
		a.KeywordMatches = matches
		a.Score = score
	}

	a.StudentAnswer = studentAnswer
	return a
}

// gradeShortAnswer 简答题基于关键词评分
// 核心算法：遍历所有关键词，检查学生答案是否包含该关键词
// 得分 = Σ(匹配的关键词权重 / 总权重) × 题目满分
func gradeShortAnswer(keywords []models.Keyword, studentAnswer string, maxScore float64) ([]models.KeywordMatch, float64) {
	matches := make([]models.KeywordMatch, 0, len(keywords))
	var totalWeight float64
	var earnedWeight float64

	for _, kw := range keywords {
		matched := matchKeyword(studentAnswer, kw.Word)
		weight := kw.Weight
		if weight <= 0 {
			weight = 1 // 默认权重为1
		}

		match := models.KeywordMatch{
			Keyword: kw.Word,
			Weight:  weight,
			Matched: matched,
			Score:   0,
		}

		totalWeight += weight
		if matched {
			earnedWeight += weight
			match.Score = (weight / totalWeight) * maxScore // 临时值，最终修正
		}
		matches = append(matches, match)
	}

	// 没有关键词时，默认为人工批改（返回0分）
	if totalWeight == 0 {
		return matches, 0
	}

	// 按权重比例计算最终得分
	score := (earnedWeight / totalWeight) * maxScore

	// 修正每个匹配的得分
	for i := range matches {
		if matches[i].Matched {
			matches[i].Score = (matches[i].Weight / totalWeight) * maxScore
		}
	}

	return matches, roundScore(score, 1)
}

// matchKeyword 检查学生答案中是否包含关键词
// 支持中英文混合匹配，忽略大小写和空格
func matchKeyword(studentAnswer, keyword string) bool {
	sa := normalizeAnswer(studentAnswer)
	kw := normalizeAnswer(keyword)
	return strings.Contains(sa, kw)
}

// checkMultiChoice 检查多选题答案是否正确（完全匹配）
func checkMultiChoice(standardAnswer, studentAnswer string) bool {
	sa := normalizeMultiChoiceAnswer(studentAnswer)
	ca := normalizeMultiChoiceAnswer(standardAnswer)
	return sa == ca
}

// calcMultiChoicePartialScore 多选题部分得分
// 策略：选错扣分，选对但未选全给部分分
func calcMultiChoicePartialScore(standardAnswer, studentAnswer string, maxScore float64) float64 {
	sa := normalizeMultiChoiceAnswer(studentAnswer)
	ca := normalizeMultiChoiceAnswer(standardAnswer)

	correctOpts := stringToSet(ca)
	studentOpts := stringToSet(sa)

	correctCount := 0
	wrongCount := 0
	for opt, _ := range studentOpts {
		if correctOpts[opt] {
			correctCount++
		} else {
			wrongCount++
		}
	}

	totalCorrect := len(correctOpts)
	if wrongCount > 0 || correctCount == 0 {
		return 0 // 有错误选项或未作答，得0分
	}

	if correctCount < totalCorrect {
		// 漏选：按比例给分（50%起）
		return roundScore(maxScore*0.5, 1)
	}

	return maxScore
}

// 辅助函数

func normalizeAnswer(s string) string {
	s = strings.TrimSpace(s)
	s = strings.ToLower(s)
	s = strings.ReplaceAll(s, " ", "")
	s = strings.ReplaceAll(s, "，", ",")
	return s
}

func normalizeMultiChoiceAnswer(s string) string {
	s = normalizeAnswer(s)
	// 按字符排序以保证顺序无关
	chars := []rune(s)
	// 简单排序
	for i := 0; i < len(chars); i++ {
		for j := i + 1; j < len(chars); j++ {
			if chars[i] > chars[j] {
				chars[i], chars[j] = chars[j], chars[i]
			}
		}
	}
	return string(chars)
}

func stringToSet(s string) map[rune]bool {
	set := make(map[rune]bool)
	for _, c := range s {
		set[c] = true
	}
	return set
}

func roundScore(score float64, decimals int) float64 {
	pow := 1.0
	for i := 0; i < decimals; i++ {
		pow *= 10
	}
	return float64(int(score*pow+0.5)) / pow
}

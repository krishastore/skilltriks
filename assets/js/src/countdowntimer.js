import countdowntimer from '@countdowntimer/dist/js/jQuery.countdownTimer.js';

jQuery(function ($) {
	
	const quizCountDownTimer = function(stopTimer) {
		const timerElement = $(document).find('.stlms-quiz-countdown');
		if ( timerElement.length === 0 ) {
			return;
		}
		if ( stopTimer ) {
			timerElement.countdowntimer('pause', 'pause');
			return;
		}
		const startTimer = timerElement.data('timestamp');
		const minutes = startTimer / 60;
		const timerOptions = {
			minutes: minutes,
			seconds: 0,
			displayFormat: 'MS',
			regexpMatchFormat: '([0-9]{1,2}):([0-9]{1,2})',
			regexpReplaceWith: '$1m$2s',
			timeUp: function() {
				$('.stlms-next-wizard, .stlms-check-answer').attr('disabled', true);
			}
		};
		timerElement.countdowntimer(timerOptions);
	};

	$('body').on('stlms:show:step', function(e, data){
		e.preventDefault();
		if ( 1 === data.currentStepIndex ) {
			quizCountDownTimer(false);
		}
	});
	$('body').on('stlms:show:quizResult', function(e, data){
		quizCountDownTimer(true);
	});
});


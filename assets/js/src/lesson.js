/* global lessonObject, lessonModule */
/**
 * This file contains the functions needed for handle lesson module.
 *
 * @since 1.0.0
 * @output assets/js/lesson.js
 */

window.wp = window.wp || {};

/**
 * Manages the quick edit and bulk edit windows for editing posts or pages.
 *
 * @namespace lessonModule
 *
 * @since 1.0.0
 *
 * @type {Object}
 *
 * @property {string} type The type of inline editor.
 * @property {string} what The prefix before the post ID.
 *
 */
( function ($, wp) {

		window.lessonModule = {
			/**
			 * Snackbar notice.
			 */
			snackbarNotice: function (message) {
				const _t = this;
				$('.stlms-snackbar-notice').find('p').html(message);
				$('.stlms-snackbar-notice').toggleClass('open', 1000);
				if ($('.stlms-snackbar-notice').hasClass('open')) {
					setTimeout(function () {
						_t.snackbarNotice('');
					}, 3000);
				}
			},

			/**
			 * Initializes the inline editor.
			 */
			init: function () {
				const _this = this;
				_this.dialogInit();
				_this.addMedia();
				_this.handleMaterials();

				$(document).on("click", '[data-modal="assign_lesson"]', function (e) {
					e.preventDefault();
					$("#course_list_modal").dialog("open");
				} );

				// Inline quick edit.
				$(document).on('click', '.post-type-stlms_lesson .button-link.editinline', function(e) {
					e.preventDefault();
					const currentRow = $(this).parents('tr');
					const editRow = currentRow.next('tr.hidden').next('tr.inline-edit-row');

					$('.inline-edit-private', editRow).parents('div.inline-edit-group').remove();
					const rightCustomBox = $('.inline-edit-col-right:not(.inline-edit-lesson):visible', editRow);
					const selectedStatus = $('select', rightCustomBox).val();
					const duration = $("td.duration.column-duration span.duration-val", currentRow).text();
					const durationType = $("td.duration.column-duration span.duration-type", currentRow).text();
					const selectedCourses = $("td.course.column-course a[data-course_id]", currentRow).map(function() {
						return $(this).data('course_id');
					}).get();
					$(' > *', rightCustomBox).appendTo('.inline-edit-col-left:visible');
					jQuery('.inline-edit-col-left:visible select[name="_status"]').val(selectedStatus);
					$(".inline-edit-lesson-item:visible input:not(:checkbox)", editRow ).val(duration.replace(/[^0-9]/g, ''));
					$(".inline-edit-lesson-item:visible select", editRow ).val(durationType);
					if ( selectedCourses && selectedCourses.length ) {
						$.each(selectedCourses, function(i, v){
							$('.stlms_course-checklist:visible input[value="' + v + '"]', editRow ).attr('checked', true).prop('checked', true);
						});
					}
				});
			},

			/**
			 * Dialog box.
			 */
			dialogInit: function () {
				const _this = this;
				$('#course_list_modal').dialog({
					title: lessonObject.i18n.PopupTitle,
					dialogClass: "wp-dialog stlms-modal",
					autoOpen: false,
					draggable: false,
					width: "auto",
					modal: true,
					resizable: false,
					closeOnEscape: true,
					position: {
						my: "center",
						at: "center",
						of: window,
					},
					open: function (event, ui) {
						$('#stlms_course_list').load(
							lessonObject.contentLoadUrl + ' #stlms_course_list > *',
							{
								fetch_courses: 1,
								post_id: $('#post_ID').val()
							},
							function () {
								$('.stlms-choose-course').trigger('change');
							}
						);
					},
					create: function () {},
				});

				$(document).on('change', '.stlms-choose-course', function () {
					const totalChecked = $("input:checkbox:checked", $(this).parents('ul'));
					$(this)
					.parents('.stlms-qus-bank-modal')
					.find('.stlms-add-course')
					.attr('disabled', function () {
						return false;
					})
					.next('.stlms-qus-selected')
					.text(function (i, txt) {
						return txt.replace(/\d+/, totalChecked.length);
					});
				});

				$(document).on('click', '.stlms-add-course', function (e) {
					const _btn = $(this);
					const courseIds = $('.stlms-choose-course:checked')
					.map(function () {
						return $(this).val();
					})
					.get();
					const postId = $('#post_ID').val();

					$('.stlms-choose-quiz:visible').attr('disabled', true);
					_btn.parent('div')
					.find('span.spinner')
					.addClass('is-active')
					.parent('div')
					.find('button')
					.attr('disabled', true);

					$.post( lessonObject.ajaxurl,
					{
						action: 'stlms_assign_to_course',
						stlms_nonce: lessonObject.nonce,
						selected: courseIds,
						post_id: postId,
					},
					function (data) {
						$('.stlms-choose-quiz:visible').removeAttr('disabled');
						_btn.parent('div')
						.find('span.spinner')
						.removeClass('is-active')
						.parent('div')
						.removeAttr('disabled');
						$('#course_list_modal').dialog('close');
						_this.snackbarNotice(data.message);
					},
					'json'
					);
					e.preventDefault();
				});

				$(document).on('input', 'input.stlms-qus-bank-search', function () {
					const searchBox = $(this);
					const searchKeyword = searchBox.val();
					clearTimeout($.data(this, "timer"));
					$(this).data( 'timer', setTimeout(function() {
						searchBox
						.addClass("ui-autocomplete-loading")
						.parents('.stlms-qus-bank-modal')
						.addClass("searching")
						.find('.stlms-qus-list-scroll li')
						.each(function(i, e) {
							const text = jQuery(e).find('label').text().toLowerCase();
							const matched = text.indexOf(searchKeyword.toLowerCase());
							if ( matched >= 0 ) {
								$(e).removeClass('hidden');
								return;
							}
							$(e).addClass('hidden');
						})
						.parent('.stlms-qus-list-scroll')
						.after(function() {
							$(this).next('p').remove();
							if( 0 === $(this).find('li:not(.hidden)').length ) {
								return '<p>' + lessonObject?.i18n.emptySearchResult + '</p>';
							}
							return '';
						})
						.parents('.stlms-qus-bank-modal')
						.removeClass("searching")
						.find('.ui-autocomplete-loading')
						.removeClass('ui-autocomplete-loading');
					}, 500));
				});
			},
			/**
			 * Init text editor.
			 */
			textEditorInit: function(editorId) {
				wp.editor.initialize(
					editorId,
					{ 
						tinymce: {
							wpautop: true,
							plugins : 'charmap colorpicker hr lists paste tabfocus textcolor fullscreen wordpress wpautoresize wpeditimage wpemoji wpgallery wplink wptextpattern',
							toolbar1: 'formatselect,bold,italic,bullist,numlist,blockquote,alignleft,aligncenter,alignright,link,wp_more,spellchecker,fullscreen,wp_adv,listbuttons',
							toolbar2: 'styleselect,strikethrough,hr,forecolor,pastetext,removeformat,charmap,outdent,indent,undo,redo,wp_help',
							textarea_rows : 15
						},
						quicktags: {
							buttons: 'strong,em,link,block,del,ins,img,ul,ol,li,code,more,close'
						},
						mediaButtons: true,
					}
				);
			},

			/**
			 * Remove text editor.
			 *
			 * @param string editorId 
			 */
			removetextEditor: function(editorId) {
				wp.editor.remove(editorId);
			},

			/**
			 * Add media.
			 */
			addMedia: function() {
				const _this = this;
				// Change media type.
				$(document).on('change', '.media-type-select input:radio', function() {
					const mediaType = $(this).val();
					if ( 'text' === mediaType ) {
						$('.stlms-video-type-box').addClass('hidden');
						$('.lesson-media-editor').removeClass('hidden');
						if ( ! _this.editorLoaded ) {
							_this.editorLoaded = true;
							_this.textEditorInit('media_text_editor');
						}
						return;
					}
					_this.editorLoaded = false;
					_this.removetextEditor('media_text_editor');
					$('.lesson-media-editor, .stlms-video-type-box').addClass('hidden');
					$('#media_' + mediaType).removeClass('hidden');
				});
				$('.media-type-select input:radio:checked').trigger('change');

				// On upload button click.
				$( 'body' ).on( 'click', '.stlms-open-media', function( e ) {
					e.preventDefault();
					const libraryType = $(this).attr('data-library_type');
					const allowedExt = $(this).attr('data-ext');
					const button = $( this );

					const wp_media_uploader = wp.media( {
						state: 'customState',
						states: [
							new wp.media.controller.Library({
								id: 'customState', 
								library: wp.media.query({
									type: libraryType,
								}),
								multiple: false,
								date: false
							})
						]
					} ).on( 'select', function() { // it also has "open" and "close" events
						let attachment = {
							id: 0,
							name: '',
							url: ''
						};
						let buttonText = lessonObject.i18n.emptyMediaButtonTitle;
						let mediaName  = lessonObject.i18n.nullMediaMessage;
						if ( wp_media_uploader.state().get( 'selection' ).length ) {
							attachment = wp_media_uploader.state().get( 'selection' ).first().toJSON();
							const attachmentUrl = attachment.url;
							mediaName = '<a href="' + attachmentUrl + '" target="_blank">' + attachmentUrl.split('/').pop() + '</a>';
							buttonText = lessonObject.i18n.MediaButtonTitle;
					  	}
						button
						.text(buttonText)
						.parent()
						.find('span.stlms-media-name')
						.html(mediaName);
						button.parent().find( 'input:hidden' ).val( attachment.id ).trigger( 'change' );
						wp_media_uploader.close();
					} )
					.on( 'selection:toggle', function() {
						$(wp_media_uploader?.el)
						.find('button.media-button-select')
						.removeAttr('disabled');
					} )
					.once( 'uploader:ready', function() {
						const uploader = wp_media_uploader.uploader.uploader.uploader;
						uploader.setOption(
							'filters',
							{
								mime_types: [
									{
										extensions: allowedExt
									}
								]
							}
    					);
					} );
					
					$(document).on( 'click', '.media-button-select', function() {
						wp_media_uploader.trigger('select');
					} );

					wp_media_uploader.on( 'open', function() {
						const selectedVal = button.parent().find( 'input:hidden' ).val();
						if ( '' === selectedVal ) {
							return;
						}
						const selection = wp_media_uploader.state().get('selection');
						const attachment = wp.media.attachment(selectedVal);
						attachment.fetch();
						selection.add( attachment ? [ attachment ] : [] );
					} );

					wp_media_uploader.open();
				});
			},
			
			/**
			 * Rename input name.
			 */
			inputRename: function () {
				$('.stlms-materials-item').each(function(index, item) {
					$(item).find('input, select, textarea').attr('name', function( i, val ) {
						val = val.replace(/\[([0-9]+)\]/g, '[' + index + ']');
						return val;
					});
				});
			},

			/**
			 * Handle materials.
			 */
			handleMaterials: function() {
				const _this = this;
				$(document).on('click', '.stlms-materials-box__footer button', function(e) {
					const tmpl = $('#materials_item_tmpl').html();
					const parentElement = $(this).parents('.stlms-materials-box').find('.stlms-materials-box__body .stlms-materials-list');
					$(tmpl).appendTo(parentElement);
					_this.inputRename();
					e.preventDefault();
				});
				$(document).on('change', '.material-type select', function() {
					const type = $(this).val();
					const parentElement = $(this).parents('.stlms-materials-item');
					if ( 'external' === type ) {
						$('[data-media_type="choose_file"]', parentElement).addClass('hidden');
						$('[data-media_type="file_url"]', parentElement).removeClass('hidden');
						return;
					}
					$('[data-media_type="file_url"]', parentElement).addClass('hidden');
					$('[data-media_type="choose_file"]', parentElement).removeClass('hidden');
				});
				$(document).on('click', 'button.stlms-remove-material, a.stlms-delete-link', function(e) {
					$(this)
					.parents('.stlms-materials-list-item')
					.remove();
					_this.inputRename();
					e.preventDefault();
				});
				// Edit Material
				$(document).on('click', '.stlms-materials-list-action .edit-material', function(e) {
					$('.stlms-materials-list-item:not(.material-add-new)').find('.stlms-save-material').trigger('click');
					$(this)
					.parents('ul')
					.addClass('hidden')
					.parent('.stlms-materials-list-item')
					.find('.stlms-materials-item')
					.removeClass('hidden');
					e.preventDefault();
				} );

				// Save Material
				$(document).on('click', '.stlms-save-material', function(e) {
					const parentElement = $(this).parents('.stlms-materials-list-item');
					const fileTitle = $('input.material-file-title', parentElement ).val();
					const typeText = $('option:selected', $(parentElement).find('.material-type select') ).text();
					parentElement
					.find('li.assignment-type')
					.text(typeText)
					.parent('ul')
					.find('li.assignment-title')
					.text(fileTitle)
					.parents('.stlms-materials-list-item')
					.removeClass('material-add-new')
					.find('ul.hidden')
					.removeClass('hidden')
					.next('.stlms-materials-item')
					.addClass('hidden');
					e.preventDefault();
				} );
			}
		};
		$(function () {
			lessonModule.init();
		});
} )(jQuery, window.wp);

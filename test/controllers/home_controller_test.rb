require "test_helper"

class HomeControllerTest < ActionDispatch::IntegrationTest
  test "landing page embeds each search as a live demo" do
    get root_path

    assert_response :success
    assert_select "turbo-frame[data-turbo-action]", false, "demo searches stay on the homepage"
    assert_select "[autofocus]", false
    assert_select "turbo-frame#demo-keyword form[action=?] input[name=query]", dialogues_path
    assert_select "turbo-frame#demo-rag form[action=?] input[name=query]", episode_texts_path
    assert_select "turbo-frame#demo-agent form[action=?] input[name=q]", ask_path
  end

  test "headline_marks escapes text and marks the matches" do
    helper = Class.new { include ActionView::Helpers, HomeHelper }.new
    assert_equal "You will be <mark>assimilated</mark> &lt;b&gt;", helper.headline_marks("You will be ⟦assimilated⟧ <b>")
  end
end
